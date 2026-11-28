"""
eval/compare_runs.py — build comparison tables from two eval result files.

Token optimisation (baseline vs optimised, same eval set, same model):
  python eval/compare_runs.py --kind tokens \
      eval/results/eval_live_a_baseline_v1_<ts>.json eval/results/eval_live_a_<ts>.json

Model comparison (Model A vs Model B, same strategy):
  python eval/compare_runs.py --kind models \
      eval/results/eval_live_a_<ts>.json eval/results/eval_live_b_<ts>.json

Writes eval/results/comparison_<kind>.md — paste it into PROMPTS.md and take a screenshot
for evidence/. Refuses offline runs and runs with failed Nexus calls, because those are not
valid evidence.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load(path: str) -> dict:
    d = json.loads(Path(path).read_text())
    s = d["summary"]
    if s["mode"] != "live":
        sys.exit(f"{path}: offline run — not valid evidence. Re-run with a Nexus key.")
    if not s.get("valid_as_ai_evidence"):
        sys.exit(f"{path}: {s.get('nexus_calls_failed')} Nexus call(s) failed — fix and re-run first.")
    return d


def stats(d: dict) -> dict:
    s, results = d["summary"], d["results"]
    vision = [row for r in results for row in r.get("usage", []) if row["task"] == "vision"]
    stt = [row for r in results for row in r.get("usage", []) if row["task"] == "stt"]
    cases_run = sum(1 for r in results if r.get("run"))
    return {
        "Explain model(s)": ", ".join(s["explain_models_seen"]) or "—",
        "Strategy": s.get("strategy", "—"),
        "Cases PASS / total": f"{s['passed']} / {s['cases']}",
        "Explain LLM calls": s["explain_llm_calls"],
        "Explain input tokens": s["explain_input_tokens"],
        "Explain output tokens": s["explain_output_tokens"],
        "Input tokens per analysed case": round(s["explain_input_tokens"] / max(1, cases_run)),
        "Vision tokens (in/out)": f"{sum(v['input_tokens'] for v in vision)}/{sum(v['output_tokens'] for v in vision)}",
        "STT calls": sum(v["calls"] for v in stt),
        "Avg analysis latency (ms)": s["avg_analysis_latency_ms"],
        "Precision": s["avg_precision"],
        "Recall": s["avg_recall"],
        "Evidence linkage": s["avg_evidence_linkage"],
        "Unknown-when-no-evidence accuracy": s["avg_unknown_accuracy"],
        "Run time (UTC)": s["timestamp_utc"],
    }


def pct(a, b):
    try:
        return f"{(b - a) / a * 100:+.1f}%"
    except (TypeError, ZeroDivisionError):
        return "—"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--kind", choices=["tokens", "models"], required=True)
    ap.add_argument("first")
    ap.add_argument("second")
    args = ap.parse_args()

    a, b = stats(load(args.first)), stats(load(args.second))
    left, right = ("Baseline (v1)", "Optimised") if args.kind == "tokens" else ("Model A", "Model B")
    lines = [f"| Metric | {left} | {right} | Change |", "|---|---|---|---|"]
    for k in a:
        change = pct(a[k], b[k]) if isinstance(a[k], (int, float)) and isinstance(b[k], (int, float)) else ""
        lines.append(f"| {k} | {a[k]} | {b[k]} | {change} |")
    title = ("Token optimisation — baseline vs optimised (same 15-case eval set, real Nexus usage data)"
             if args.kind == "tokens" else "Nexus model comparison (same 15-case eval set, real Nexus usage data)")
    md = [f"## {title}", "", *lines, "",
          f"Source files: `{Path(args.first).name}`, `{Path(args.second).name}`", ""]
    out = ROOT / "eval" / "results" / f"comparison_{args.kind}.md"
    out.write_text("\n".join(md))
    print("\n".join(md))
    print(f"Saved {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
