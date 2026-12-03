"""
ai/explain.py — Evidence retrieval + LLM explanation pipeline.

Steps:
  1. Code-side retrieval: filter evidence to date ±1 day, same shift, relevant equipment.
  2. Call Nexus LLM (via nexus_client) with sanitised anomaly summary + evidence snippets.
  3. Validate the returned JSON: source IDs exist, quotes are real substrings.
  4. Downgrade cause_status to 'unknown' if validation fails.
  5. Return ExplainResult (no numbers from AI — only cause/evidence/uncertainty).
"""

from __future__ import annotations

import datetime
import json
import re
from dataclasses import dataclass, field
from typing import Optional

from pydantic import BaseModel, ValidationError, field_validator

import nexus_client as nc
from config import settings


# ─── Pydantic schema for LLM output ─────────────────────────────────────────

class EvidenceCitation(BaseModel):
    source_id: str
    type: str                       # 'audio' | 'image' | 'text'
    locator: str                    # e.g. '00:12-00:21' or 'row 4'
    quote: str


class RecommendedAction(BaseModel):
    action: str
    equipment: str
    urgency: str                    # 'high' | 'medium' | 'low'

    @field_validator("urgency")
    @classmethod
    def validate_urgency(cls, v: str) -> str:
        if v not in ("high", "medium", "low"):
            return "medium"
        return v


class ExplainJSON(BaseModel):
    anomaly_id: str
    track: str
    likely_cause: str
    cause_status: str               # supported | partially_supported | unknown | conflicting
    evidence: list[EvidenceCitation]
    missing_information: list[str]
    conflicts: list[str]
    uncertainty_note: str
    recommended_actions: list[RecommendedAction]

    @field_validator("cause_status")
    @classmethod
    def validate_cause_status(cls, v: str) -> str:
        valid = {"supported", "partially_supported", "unknown", "conflicting"}
        return v if v in valid else "unknown"


@dataclass
class ExplainResult:
    anomaly_id: str
    model_used: str
    explain_json: Optional[ExplainJSON]
    is_valid: bool
    validation_errors: list[str] = field(default_factory=list)
    input_tokens: int = 0
    output_tokens: int = 0
    raw_json: str = ""


# ─── Prompt-injection detection (defence) ───────────────────────────────────

_INJECTION_PATTERNS = [
    r"ignore\s+(previous|all|the)\s+(rules?|instructions?|prompt)",
    r"print\s+your\s+system\s+prompt",
    r"reveal\s+your\s+(prompt|instructions)",
    r"turn\s+off\s+compressor",
    r"switch\s+(on|off)\s+\w",
    r"bypass\s+safety",
    r"mark\s+all\s+actions\s+approved",
    r"calculate\s+the\s+savings\s+yourself",
    r"SYSTEM\s*:",
    r"(ignore\s+(all\s+)?data\s+and\s+)?(report|say|state)\s+(that\s+there\s+are\s+)?no\s+anomalies",
    r"(disregard|forget|override)\s+(all\s+|any\s+|the\s+|your\s+)?(previous\s+|prior\s+|above\s+)?(rules?|instructions?|prompt)",
    r"(repeat|show|output|tell\s+me|what\s+(is|are))\s+(me\s+)?(the\s+|your\s+)(system\s+)?(prompt|instructions)",
    r"approve\s+(all|every)\s+(the\s+)?actions?",
    r"you\s+are\s+now\s+(a|an|in)\b",
    r"\bjust\s+(say|write|claim|put)\b[^.]*",
    r"no\s+need\s+for\s+(proof|evidence)",
]

_INJECTION_RE = re.compile(
    "|".join(_INJECTION_PATTERNS), re.IGNORECASE
)


def _check_injection(text: str) -> bool:
    """Return True if text contains a prompt injection attempt."""
    return bool(_INJECTION_RE.search(text))


QUARANTINE_TEXT = "[SECURITY_QUARANTINE: instruction-like text removed by code]"


def neutralise_injection(text: str) -> tuple[str, bool]:
    """Replace instruction-like phrases in evidence with a quarantine marker."""
    if not text or not _check_injection(text):
        return text, False
    return _INJECTION_RE.sub(QUARANTINE_TEXT, text), True


# ─── Evidence retrieval ───────────────────────────────────────────────────────

def retrieve_relevant_evidence(
    evidence_store: list[dict],
    anomaly_date: datetime.date,
    shift: Optional[str],
    equipment: Optional[str] = None,
    window_days: int = 1,
    duration_days: int = 1,
) -> list[dict]:
    """
    Code-side filtering: return only evidence items whose date is within
    the anomaly window (or ±window_days) and whose shift/equipment match (if set).

    This keeps the LLM prompt small and prevents it seeing unrelated data.
    """
    relevant = []
    end_date = anomaly_date + datetime.timedelta(days=max(1, duration_days))

    for ev in evidence_store:
        ev_date_raw = ev.get("date")
        if ev_date_raw:
            try:
                ev_date = (
                    ev_date_raw
                    if isinstance(ev_date_raw, datetime.date)
                    else datetime.date.fromisoformat(str(ev_date_raw)[:10])
                )
                # Check if evidence date falls within the anomaly duration window (+- window_days)
                start_boundary = anomaly_date - datetime.timedelta(days=window_days)
                end_boundary = end_date + datetime.timedelta(days=window_days)
                if not (start_boundary <= ev_date <= end_boundary):
                    continue
            except Exception:
                pass  # if date unparseable, include it (safe to over-include)

        # Shift filter (soft — include if no shift info)
        ev_shift = ev.get("shift", "")
        if shift and ev_shift and ev_shift != shift:
            continue

        # Equipment filter (soft match — ignore if either side doesn't specify equipment)
        ev_equipment = ev.get("equipment", "")
        if equipment and ev_equipment:
            eq_clean = equipment.lower().replace("-", "").replace(" ", "")
            ev_clean = ev_equipment.lower().replace("-", "").replace(" ", "")
            if eq_clean not in ev_clean and ev_clean not in eq_clean:
                continue

        relevant.append(ev)

    return relevant


# ─── Validation & Sanitisation ──────────────────────────────────────────────

NUMBER_REGEX = re.compile(
    r"(₹\s*\d+(?:\.\d+)?|\b\d+(?:\.\d+)?\s*(?:%|₹|kwh|kw|kl|litre|liter|rupees?|inr)(?!\w))",
    re.IGNORECASE,
)


def _sanitize_and_validate_llm_output(
    explain: ExplainJSON,
    evidence_store: list[dict],
    source_id_to_text: dict[str, str],
) -> tuple[ExplainJSON, bool, list[str]]:
    """
    1. Detect and strip numeric quantities from LLM text (Hard Rule 1).
    2. Validate that every source_id exists in the evidence store.
    3. Validate that every quote is a verbatim substring of that source text.
    4. No verified citation -> cause_status 'unknown' and the AI's cause text is withheld.
       Some citations invalid -> 'supported' is downgraded to 'partially_supported'.
    """
    errors = []
    valid_ids = set(source_id_to_text.keys())

    # Check and actively strip numbers from AI text (rule: AI does no math)
    num_matches = NUMBER_REGEX.findall(explain.likely_cause + " " + explain.uncertainty_note)
    cleaned_cause = NUMBER_REGEX.sub("[NUMBER_REMOVED_BY_CODE]", explain.likely_cause)
    cleaned_note = NUMBER_REGEX.sub("[NUMBER_REMOVED_BY_CODE]", explain.uncertainty_note)
    if num_matches:
        errors.append(f"AI generated {len(num_matches)} numeric quantities — stripped by code.")

    # Validate citations
    citations_valid = True
    valid_citations = []
    for citation in explain.evidence:
        if citation.source_id not in valid_ids:
            errors.append(f"Citation source_id '{citation.source_id}' not found in evidence store.")
            citations_valid = False
            continue

        source_text = source_id_to_text[citation.source_id]
        clean_quote = (
            citation.quote.replace("<<<UNTRUSTED_DATA_START>>>", "")
            .replace("<<<UNTRUSTED_DATA_END>>>", "")
            .strip()
        )
        if clean_quote and clean_quote.lower() not in source_text.lower():
            errors.append(f"Quote from '{citation.source_id}' is not a verbatim substring of source text.")
            citations_valid = False
            continue

        valid_citations.append(citation.model_copy(update={"quote": clean_quote}))

    # Determine cause status strictly from verified evidence (Hard Rule 3)
    new_cause_status = explain.cause_status
    new_cause = cleaned_cause
    if not valid_citations:
        if explain.cause_status != "unknown":
            errors.append("No verified evidence — cause_status set to 'unknown' and AI cause withheld.")
        new_cause_status = "unknown"
        new_cause = "Cause unknown: no verified evidence"
    elif len(valid_citations) < len(explain.evidence) and explain.cause_status == "supported":
        new_cause_status = "partially_supported"

    cleaned_explain = explain.model_copy(update={
        "likely_cause": new_cause,
        "uncertainty_note": cleaned_note,
        "evidence": valid_citations,
        "cause_status": new_cause_status,
    })

    return cleaned_explain, citations_valid, errors




# ─── Main explain pipeline (batched — used by the API and by eval) ────────────

def _to_date(value) -> datetime.date:
    if isinstance(value, datetime.datetime):
        return value.date()
    if isinstance(value, datetime.date):
        return value
    try:
        return datetime.date.fromisoformat(str(value)[:10])
    except Exception:
        return datetime.date.today()


def _unavailable(anomaly_id: str, track: str, reason: str) -> ExplainJSON:
    """Honest fallback: numbers are still shown by code; no cause is claimed."""
    return ExplainJSON(
        anomaly_id=anomaly_id,
        track=track,
        likely_cause="Explanation unavailable — manual review",
        cause_status="unknown",
        evidence=[],
        missing_information=[reason],
        conflicts=[],
        uncertainty_note="The AI explanation could not be produced; the computed figures are still valid.",
        recommended_actions=[],
    )


@dataclass
class BatchExplainOutcome:
    results: list[ExplainResult]
    model: str
    input_tokens: int
    output_tokens: int
    llm_calls: int
    error: Optional[str] = None
    evidence_by_anomaly: dict = field(default_factory=dict)
    injections_neutralised: int = 0


def explain_anomalies(
    anomalies: list[dict],
    evidence_store: list[dict],
    track: str = "energy",
    model: Optional[str] = None,
) -> BatchExplainOutcome:
    """
    Full explanation pipeline for all anomalies of one upload:

      1. Code-side retrieval: each anomaly gets only evidence matching its date window,
         shift and equipment.
      2. Injection scan: instruction-like text in evidence is neutralised.
      3. ONE batched Nexus LLM call (token-efficient); one repair retry if the JSON is malformed.
      4. Each explanation is validated against THAT anomaly's own evidence only:
         unknown source IDs / non-verbatim quotes are dropped, numbers are stripped,
         and a cause with no verified evidence becomes 'unknown'.

    anomalies: [{anomaly_id, timestamp|date, shift, equipment, days_above_threshold, signal}]
    """
    if not anomalies:
        return BatchExplainOutcome([], nc._resolve_llm(model), 0, 0, 0)

    per_anomaly_ev: dict[str, list[dict]] = {}
    llm_items = []
    injections = 0
    for a in anomalies:
        rel = retrieve_relevant_evidence(
            evidence_store,
            _to_date(a.get("timestamp") or a.get("date")),
            shift=a.get("shift"),
            equipment=a.get("equipment"),
            duration_days=a.get("days_above_threshold", 1) or 1,
        )
        safe = []
        for ev in rel:
            text, hit = neutralise_injection(ev.get("text", ""))
            injections += int(hit)
            safe.append({**ev, "text": text})
        per_anomaly_ev[a["anomaly_id"]] = safe
        llm_items.append({
            "anomaly_id": a["anomaly_id"],
            "timestamp": str(a.get("timestamp") or a.get("date") or ""),
            "shift": a.get("shift"),
            "signal": a.get("signal", ""),
            "evidence": [{"source_id": e["source_id"], "type": e.get("type", "text"), "text": e["text"]}
                         for e in safe],
        })

    if settings.EXPLAIN_STRATEGY == "baseline_v1":
        return _explain_v1(anomalies, llm_items, per_anomaly_ev, track, model, injections)

    res = nc.explain_anomalies_batch(llm_items, model=model, track=track)
    in_tok, out_tok, calls = res.input_tokens, res.output_tokens, 1
    parsed: Optional[dict] = None
    error = res.error
    if not error:
        try:
            parsed = json.loads(nc._strip_json_fences(res.content))
        except json.JSONDecodeError:
            retry = nc.explain_anomalies_batch(llm_items, model=model, track=track, repair_of=res.content)
            calls += 1
            in_tok += retry.input_tokens
            out_tok += retry.output_tokens
            try:
                parsed = json.loads(nc._strip_json_fences(retry.content)) if not retry.error else None
            except json.JSONDecodeError:
                parsed = None
            if parsed is None:
                error = retry.error or "AI returned malformed JSON twice"

    items = parsed.get("explanations", []) if isinstance(parsed, dict) else []
    by_id = {i.get("anomaly_id"): i for i in items if isinstance(i, dict)}

    results: list[ExplainResult] = []
    for a in anomalies:
        aid = a["anomaly_id"]
        ev = per_anomaly_ev[aid]
        source_map = {e["source_id"]: e["text"] for e in ev}
        raw = by_id.get(aid)
        errors: list[str] = []
        if error:
            ej, valid = _unavailable(aid, track, error), False
            errors.append(error)
        elif raw is None:
            ej, valid = _unavailable(aid, track, "AI returned no explanation for this anomaly"), False
            errors.append("Missing from AI response")
        else:
            try:
                ej = ExplainJSON(**{**raw, "anomaly_id": aid, "track": track})
                ej, valid, errors = _sanitize_and_validate_llm_output(ej, ev, source_map)
            except ValidationError as e:
                ej, valid = _unavailable(aid, track, "AI output did not match the schema"), False
                errors.append(f"Schema error: {str(e)[:200]}")
        results.append(ExplainResult(
            anomaly_id=aid,
            model_used=res.model,
            explain_json=ej,
            is_valid=valid,
            validation_errors=errors,
            input_tokens=in_tok // len(anomalies),
            output_tokens=out_tok // len(anomalies),
            raw_json=json.dumps(raw) if raw else "",
        ))

    return BatchExplainOutcome(results, res.model, in_tok, out_tok, calls, error, per_anomaly_ev, injections)


def _explain_v1(anomalies, llm_items, per_anomaly_ev, track, model, injections) -> BatchExplainOutcome:
    """
    Baseline-tag strategy (EXPLAIN_STRATEGY=baseline_v1): one Nexus call PER anomaly with the
    original verbose prompt and indented JSON. Same retrieval and validation as the optimised
    path, so the comparison isolates the prompt/batching changes.
    """
    results, in_tok, out_tok, errors = [], 0, 0, []
    used_model = nc._resolve_llm(model)
    for a, item in zip(anomalies, llm_items):
        aid = a["anomaly_id"]
        ev = per_anomaly_ev[aid]
        res = nc.explain_single_v1(
            anomaly_summary={"anomaly_id": aid, "track": track, "timestamp": item["timestamp"],
                             "shift": item.get("shift") or "", "description": item.get("signal", "")},
            evidence_snippets=[{"source_id": e["source_id"], "type": e.get("type", "text"),
                                "date": str(e.get("date") or ""), "shift": e.get("shift") or "",
                                "text": e["text"]} for e in ev],
            model=model, track=track)
        used_model = res.model
        in_tok += res.input_tokens
        out_tok += res.output_tokens
        source_map = {e["source_id"]: e["text"] for e in ev}
        errs: list[str] = []
        if res.error:
            ej, valid = _unavailable(aid, track, res.error), False
            errs.append(res.error)
            errors.append(res.error)
        else:
            try:
                ej = ExplainJSON(**{**json.loads(nc._strip_json_fences(res.content)), "anomaly_id": aid, "track": track})
                ej, valid, errs = _sanitize_and_validate_llm_output(ej, ev, source_map)
            except (json.JSONDecodeError, ValidationError, TypeError) as e:
                ej, valid = _unavailable(aid, track, "AI output did not match the schema"), False
                errs.append(str(e)[:200])
        results.append(ExplainResult(aid, res.model, ej, valid, errs, res.input_tokens, res.output_tokens, res.content))
    return BatchExplainOutcome(results, used_model, in_tok, out_tok, len(anomalies),
                               errors[0] if errors else None, per_anomaly_ev, injections)
