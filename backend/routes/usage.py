"""
routes/usage.py — Nexus usage log (evidence for token optimisation and model comparison).

GET /api/usage/summary?since_id=0  — totals per task + model (calls, tokens, latency, failures)
GET /api/usage/recent?limit=50      — latest individual calls
GET /api/usage/last_id              — id of the newest row (use as since_id before a run)

Every Nexus call made by nexus_client.py is logged with the token counts reported by the
API itself. Rows with model 'offline-mock' come from offline mode and are not Nexus usage.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from db.database import get_db
from db.models import TokenUsage

router = APIRouter(prefix="/api/usage", tags=["usage"])


@router.get("/last_id")
def last_id(db: Session = Depends(get_db)):
    return {"last_id": db.query(func.max(TokenUsage.id)).scalar() or 0}


@router.get("/summary")
def summary(since_id: int = Query(0, ge=0), db: Session = Depends(get_db)):
    rows = (
        db.query(
            TokenUsage.task,
            TokenUsage.model,
            func.count(TokenUsage.id),
            func.sum(TokenUsage.input_tokens),
            func.sum(TokenUsage.output_tokens),
            func.avg(TokenUsage.latency_ms),
            func.sum(func.cast(~TokenUsage.success, type_=TokenUsage.id.type)),
        )
        .filter(TokenUsage.id > since_id)
        .group_by(TokenUsage.task, TokenUsage.model)
        .all()
    )
    out = []
    for task, model, calls, tin, tout, lat, fails in rows:
        out.append({
            "task": task,
            "model": model,
            "calls": calls,
            "input_tokens": int(tin or 0),
            "output_tokens": int(tout or 0),
            "avg_latency_ms": round(float(lat or 0)),
            "failed_calls": int(fails or 0),
            "is_offline_mock": model == "offline-mock",
        })
    return {"since_id": since_id, "rows": sorted(out, key=lambda r: (r["task"], r["model"]))}


@router.get("/recent")
def recent(limit: int = Query(50, ge=1, le=500), db: Session = Depends(get_db)):
    rows = db.query(TokenUsage).order_by(TokenUsage.id.desc()).limit(limit).all()
    return [
        {
            "id": r.id, "task": r.task, "model": r.model,
            "input_tokens": r.input_tokens, "output_tokens": r.output_tokens,
            "latency_ms": r.latency_ms, "success": r.success,
            "error": r.error_message, "at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
