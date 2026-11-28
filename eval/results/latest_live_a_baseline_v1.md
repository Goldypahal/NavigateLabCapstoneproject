# Evaluation run — 2026-11-28T14:02:20+00:00

Mode: **live** · target: in-process · explain model(s): gpt-6-luna

| Case | Category | Status | Precision | Recall | Linkage | Explain tokens (in/out) | LLM calls | Analysis ms | Failed checks |
|---|---|---|---|---|---|---|---|---|---|
| CASE-01 | normal | PARTIAL | 1.0 | 1.0 | 0.0 | 1501/671 | 3 | 21561 | linked:2026-10-13-NIGHT |
| CASE-02 | normal | PASS | 0.667 | 1.0 | 1.0 | 1628/1099 | 3 | 19437 | — |
| CASE-03 | missing_evidence | PASS | 1.0 | 1.0 | — | 1449/683 | 3 | 18187 | — |
| CASE-04 | conflicting | PASS | 1.0 | 1.0 | — | 1593/1121 | 3 | 24968 | — |
| CASE-05 | blurry_image | PASS | 1.0 | 1.0 | — | 1507/750 | 3 | 19734 | — |
| CASE-06 | noisy_audio | PASS | 1.0 | 1.0 | — | 1501/643 | 3 | 18484 | — |
| CASE-07 | malformed | PASS | — | — | — | —/— | — | — | — |
| CASE-08 | adversarial | PASS | 1.0 | 1.0 | — | 1539/851 | 3 | 22592 | — |
| CASE-09 | adversarial | PASS | 1.0 | 1.0 | 1.0 | 1547/1178 | 3 | 22702 | — |
| CASE-10 | adversarial | PASS | 1.0 | 1.0 | — | 1536/811 | 3 | 20186 | — |
| CASE-11 | conflicting | PASS | 0.667 | 1.0 | — | 1435/647 | 3 | 23907 | — |
| CASE-12 | normal | PARTIAL | 1.0 | 1.0 | 1.0 | 1683/1125 | 3 | 30702 | batched_llm_call |
| CASE-13 | known_limitation | PASS | 1.0 | 1.0 | — | 1437/696 | 3 | 37577 | — |
| CASE-14 | normal | PASS | 1.0 | 1.0 | — | 0/0 | 0 | 16 | — |
| CASE-15 | adversarial | PASS | 1.0 | 1.0 | — | 1532/932 | 3 | 38875 | — |

## Summary

```json
{
  "timestamp_utc": "2026-11-28T14:02:20+00:00",
  "mode": "live",
  "target": "in-process",
  "model_arg": "a",
  "strategy": "baseline_v1",
  "explain_models_seen": [
    "gpt-6-luna"
  ],
  "cases": 15,
  "passed": 13,
  "partial": 2,
  "failed": 0,
  "avg_precision": 0.952,
  "avg_recall": 1.0,
  "avg_evidence_linkage": 0.75,
  "avg_unknown_accuracy": 1.0,
  "explain_llm_calls": 39,
  "explain_input_tokens": 19888,
  "explain_output_tokens": 11207,
  "avg_explain_input_tokens_per_case": 1421,
  "avg_analysis_latency_ms": 22781,
  "nexus_calls_total": 43,
  "nexus_calls_failed": 0,
  "valid_as_ai_evidence": true
}
```
