"""
routes/analysis.py — Analysis endpoints.

POST /api/analysis/run          — trigger baseline + anomaly + explain pipeline
GET  /api/analysis/{upload_id}  — fetch analysis results
GET  /api/analysis/{upload_id}/anomalies — list anomalies with computed numbers
"""

from __future__ import annotations

import json
import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from db.database import get_db
from db.models import Anomaly, Evidence, Explanation, Action, Reading, Approval
from calc.energy import run_energy_analysis
from calc.water import run_water_analysis
from calc.cost import estimate_energy_cost, estimate_water_cost
from ai.explain import explain_anomalies
from config import settings
import pandas as pd

router = APIRouter(prefix="/api/analysis", tags=["analysis"])


class RunAnalysisRequest(BaseModel):
    upload_id: str
    track: str                          # 'energy' | 'water' | 'both'
    model: Optional[str] = None         # LLM model override for A/B testing
    threshold_pct: Optional[float] = None
    sigma: Optional[float] = None
    baseline_weeks: Optional[int] = None


class AnomalySummary(BaseModel):
    anomaly_id: str
    track: str
    timestamp: str
    shift: Optional[str]
    actual_value: float
    baseline_value: float
    deviation_pct: float
    excess_value: float
    estimated_cost: Optional[float]
    cause_status: Optional[str]
    likely_cause: Optional[str]
    uncertainty_note: Optional[str]
    action_count: int
    evidence: list[dict] = []            # verified citations only
    missing_information: list[str] = []
    conflicts: list[str] = []
    validation_errors: list[str] = []
    model_used: Optional[str] = None


@router.post("/run")
async def run_analysis(req: RunAnalysisRequest, db: Session = Depends(get_db)):
    """Run the full analysis pipeline for an upload."""
    readings = db.query(Reading).filter(Reading.upload_id == req.upload_id).all()
    if not readings:
        raise HTTPException(404, f"No readings found for upload_id={req.upload_id}")

    # Clean up prior analysis results for this upload while preserving manager decisions (Bug 7)
    existing_anomalies = db.query(Anomaly).filter(Anomaly.upload_id == req.upload_id).all()
    preserved_action_keys = set()
    for ea in existing_anomalies:
        existing_actions = db.query(Action).filter(Action.anomaly_id == ea.anomaly_id).all()
        for act in existing_actions:
            if act.status in ("approved", "edited", "rejected"):
                # Preserve manager-reviewed actions, their approvals, and verification records!
                preserved_action_keys.add((act.anomaly_id, act.action_text))
            else:
                # Remove un-reviewed pending actions
                db.delete(act)
        # Remove old explanation to regenerate fresh AI explanation
        db.query(Explanation).filter(Explanation.anomaly_id == ea.anomaly_id).delete()
    db.flush()

    evidence_rows = db.query(Evidence).filter(Evidence.upload_id == req.upload_id).all()
    evidence_store = _build_evidence_store(evidence_rows)

    tracks = [req.track] if req.track != "both" else ["energy", "water"]
    total_anomalies = 0
    total_llm_calls = total_in_tokens = total_out_tokens = injections_neutralised = 0
    ai_errors: list[str] = []


    for track in tracks:
        track_readings = [r for r in readings if r.track == track]
        if not track_readings:
            continue

        df = _readings_to_df(track_readings, track)

        # Baseline across uploads: fetch prior historical readings for baseline (Bug 6 & Bug 3)
        hist_readings = db.query(Reading).filter(
            Reading.track == track,
            Reading.upload_id != req.upload_id
        ).all()
        historical_df = _readings_to_df(hist_readings, track) if hist_readings else None

        if track == "energy":
            analysis = run_energy_analysis(
                df,
                upload_id=req.upload_id,
                threshold_pct=req.threshold_pct,
                sigma=req.sigma,
                baseline_weeks=req.baseline_weeks,
                historical_df=historical_df,
            )
            anomaly_list = analysis.anomalies
        else:
            analysis = run_water_analysis(
                df,
                upload_id=req.upload_id,
                baseline_weeks=req.baseline_weeks,
                historical_df=historical_df,
            )
            anomaly_list = analysis.anomalies

        if not anomaly_list:
            continue

        # Prepare anomaly summaries, per-anomaly filtered evidence, and persist DB anomalies
        anom_inputs = []
        anom_meta = {}

        for anom in anomaly_list:
            if track == "energy":
                cost_est = estimate_energy_cost(anom.excess_kwh, timestamp=anom.timestamp, shift=anom.shift)
                excess = anom.excess_kwh
                actual = anom.actual_kwh
                baseline = anom.baseline_kwh
                deviation_pct = anom.deviation_pct
                sigma_dev = anom.sigma_deviation
                ts = anom.timestamp
                shift = anom.shift
                anom_date = ts.date()
                eq = getattr(anom, "equipment", None)
            else:
                cost_est = estimate_water_cost(anom.total_loss_kl)
                excess = anom.total_loss_kl
                actual = anom.unaccounted_kl
                baseline = anom.baseline_unaccounted_kl
                if anom.baseline_unaccounted_kl > 0.5:
                    deviation_pct = round((anom.unaccounted_kl - anom.baseline_unaccounted_kl) / anom.baseline_unaccounted_kl * 100, 2)
                else:
                    deviation_pct = 100.0 if anom.unaccounted_kl > 0 else 0.0
                sigma_dev = None
                ts = datetime.datetime.combine(anom.date, datetime.time())
                shift = None
                anom_date = anom.date
                eq = None

            # Upsert anomaly record (avoids UNIQUE failures on re-analysis)
            existing_anom = db.query(Anomaly).filter(Anomaly.anomaly_id == anom.anomaly_id).first()
            fields = dict(
                timestamp=ts,
                shift=shift,
                weekday=ts.weekday() if ts else None,
                actual_value=actual,
                baseline_value=baseline,
                deviation_pct=deviation_pct,
                excess_value=excess,
                sigma_deviation=sigma_dev,
                estimated_cost=cost_est.total_cost,
                unaccounted_kl=anom.unaccounted_kl if track == "water" else None,
            )
            if existing_anom:
                for k, v in fields.items():
                    setattr(existing_anom, k, v)
            else:
                db.add(Anomaly(anomaly_id=anom.anomaly_id, upload_id=req.upload_id, track=track, **fields))
            db.flush()

            is_conflict = bool(getattr(anom, "is_metering_conflict", False))
            if track == "energy":
                signal = f"{shift} shift electricity use is above its same-shift baseline (flagged by code)"
            elif is_conflict:
                signal = "discharge is recorded as larger than intake — physically impossible, possible meter error"
            else:
                days = getattr(anom, "days_above_threshold", 1) or 1
                signal = f"unaccounted water above normal for {days} day(s) (flagged by code)"

            anom_inputs.append({
                "anomaly_id": anom.anomaly_id,
                "timestamp": ts,
                "shift": shift,
                "equipment": eq,
                "days_above_threshold": getattr(anom, "days_above_threshold", 1),
                "signal": signal,
            })
            anom_meta[anom.anomaly_id] = {
                "excess": excess,
                "cost": cost_est.total_cost,
                "shift": shift,
                "conflict": is_conflict,
            }
            total_anomalies += 1

        # Commit before the (slow) Nexus call: frees the SQLite write lock so the usage log
        # written by nexus_client in its own session is not lost, and keeps anomalies saved
        # even if the AI step fails.
        db.commit()

        # ONE batched Nexus call per track, with per-anomaly filtered + injection-neutralised evidence
        outcome = explain_anomalies(anom_inputs, evidence_store, track=track, model=req.model)
        total_llm_calls += outcome.llm_calls
        total_in_tokens += outcome.input_tokens
        total_out_tokens += outcome.output_tokens
        injections_neutralised += outcome.injections_neutralised
        if outcome.error:
            ai_errors.append(outcome.error)

        for er in outcome.results:
            ej = er.explain_json
            exp = Explanation(
                anomaly_id=er.anomaly_id,
                model_used=er.model_used,
                raw_json=er.raw_json or json.dumps(ej.model_dump()),
                likely_cause=ej.likely_cause,
                cause_status=ej.cause_status,
                uncertainty_note=ej.uncertainty_note,
                missing_information=json.dumps(ej.missing_information),
                conflicts=json.dumps(ej.conflicts),
                evidence_json=json.dumps([e.model_dump() for e in ej.evidence]),
                is_valid=er.is_valid,
                validation_errors=json.dumps(er.validation_errors),
                input_tokens=er.input_tokens,
                output_tokens=er.output_tokens,
            )
            db.add(exp)
            db.flush()

            meta = anom_meta[er.anomaly_id]
            cited = json.dumps([e.source_id for e in ej.evidence])
            proposals = [(ra.action, ra.equipment, ra.urgency) for ra in ej.recommended_actions]
            if meta["conflict"]:
                proposals = [("Check and recalibrate intake/discharge meters before investigating leaks",
                              "Water meters", "high")]
            elif not proposals:
                # Code-generated next step so the manager is never left with nothing to do.
                where = f"{meta['shift']} shift equipment" if meta["shift"] else "water lines and fittings"
                proposals = [(f"Manual inspection needed: walk the {where} — no field evidence explains this anomaly",
                              "Not identified", "medium")]

            action_dicts = []
            for text, equipment, urgency in proposals:
                if (er.anomaly_id, text) in preserved_action_keys:
                    continue  # keep the manager's earlier decision
                action_dicts.append({
                    "anomaly_id": er.anomaly_id,
                    "action_text": text,
                    "equipment": equipment,
                    "urgency": urgency,
                    "estimated_loss": meta["excess"],
                    "estimated_cost": meta["cost"],
                    "evidence_source_ids": cited,
                })
            for ad in action_dicts:
                db.add(Action(**ad))

    # One priority order for the whole upload (both tracks): highest ₹ loss first, then urgency.
    db.flush()
    urgency_order = {"high": 0, "medium": 1, "low": 2}
    upload_anomaly_ids = [a.anomaly_id for a in db.query(Anomaly).filter(Anomaly.upload_id == req.upload_id)]
    all_actions = db.query(Action).filter(Action.anomaly_id.in_(upload_anomaly_ids)).all() if upload_anomaly_ids else []
    all_actions.sort(key=lambda a: (-(a.estimated_cost or 0.0), urgency_order.get(a.urgency, 1), a.id))
    for rank, act in enumerate(all_actions, start=1):
        act.priority_rank = rank

    db.commit()
    return {
        "message": f"Analysis complete. {total_anomalies} anomalies found.",
        "upload_id": req.upload_id,
        "anomalies": total_anomalies,
        "llm_calls": total_llm_calls,
        "input_tokens": total_in_tokens,
        "output_tokens": total_out_tokens,
        "injections_neutralised": injections_neutralised,
        "ai_errors": ai_errors,
    }


@router.get("/{upload_id}/anomalies", response_model=list[AnomalySummary])
def get_anomalies(upload_id: str, db: Session = Depends(get_db)):
    """Return all anomalies for an upload with computed numbers and explanation status."""
    anomalies = db.query(Anomaly).filter(Anomaly.upload_id == upload_id).all()
    result = []
    for a in anomalies:
        exp = a.explanation
        result.append(AnomalySummary(
            anomaly_id=a.anomaly_id,
            track=a.track,
            timestamp=a.timestamp.isoformat(),
            shift=a.shift,
            actual_value=a.actual_value,
            baseline_value=a.baseline_value,
            deviation_pct=a.deviation_pct,
            excess_value=a.excess_value,
            estimated_cost=a.estimated_cost,
            cause_status=exp.cause_status if exp else None,
            likely_cause=exp.likely_cause if exp else None,
            uncertainty_note=exp.uncertainty_note if exp else None,
            action_count=len(a.actions),
            evidence=_loads(exp.evidence_json) if exp else [],
            missing_information=_loads(exp.missing_information) if exp else [],
            conflicts=_loads(exp.conflicts) if exp else [],
            validation_errors=_loads(exp.validation_errors) if exp else [],
            model_used=exp.model_used if exp else None,
        ))
    return sorted(result, key=lambda x: abs(x.deviation_pct), reverse=True)


def _loads(value) -> list:
    try:
        v = json.loads(value) if value else []
        return v if isinstance(v, list) else []
    except Exception:
        return []


def _build_evidence_store(evidence_rows) -> list[dict]:
    store = []
    for ev in evidence_rows:
        store.append({
            "source_id": ev.source_id,
            "type": ev.evidence_type,
            "date": ev.date.date() if ev.date else None,
            "shift": ev.shift,
            "equipment": ev.equipment,
            "text": ev.text_content or "",
        })
    return store


def _readings_to_df(readings, track: str) -> pd.DataFrame:
    rows = []
    for r in readings:
        if track == "energy":
            rows.append({"timestamp": r.timestamp, "kwh": r.kwh})
        else:
            rows.append({
                "date": r.timestamp.date(),
                "intake_kl": r.intake_kl,
                "process_kl": r.process_kl,
                "discharge_kl": r.discharge_kl,
            })
    return pd.DataFrame(rows)

