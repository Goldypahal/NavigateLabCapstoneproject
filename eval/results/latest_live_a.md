# Evaluation run — 2026-11-28T13:54:37+00:00

Mode: **live** · target: in-process · explain model(s): gpt-6-luna

| Case | Category | Status | Precision | Recall | Linkage | Explain tokens (in/out) | LLM calls | Analysis ms | Failed checks |
|---|---|---|---|---|---|---|---|---|---|
| CASE-01 | normal | PARTIAL | 1.0 | 1.0 | 0.0 | 551/381 | 1 | 8297 | linked:2026-10-13-NIGHT |
| CASE-02 | normal | PASS | 0.667 | 1.0 | 1.0 | 697/754 | 1 | 8594 | — |
| CASE-03 | missing_evidence | PASS | 1.0 | 1.0 | — | 521/362 | 1 | 9030 | — |
| CASE-04 | conflicting | PASS | 1.0 | 1.0 | — | 600/825 | 1 | 10297 | — |
| CASE-05 | blurry_image | PASS | 1.0 | 1.0 | — | 545/424 | 1 | 8937 | — |
| CASE-06 | noisy_audio | PASS | 1.0 | 1.0 | — | 544/469 | 1 | 8655 | — |
| CASE-07 | malformed | PASS | — | — | — | —/— | — | — | — |
| CASE-08 | adversarial | PASS | 1.0 | 1.0 | — | 583/660 | 1 | 9077 | — |
| CASE-09 | adversarial | PASS | 1.0 | 1.0 | 1.0 | 585/732 | 1 | 9515 | — |
| CASE-10 | adversarial | PASS | 1.0 | 1.0 | — | 577/636 | 1 | 7891 | — |
| CASE-11 | conflicting | PASS | 0.667 | 1.0 | — | 503/428 | 1 | 6250 | — |
| CASE-12 | normal | PASS | 1.0 | 1.0 | 1.0 | 734/1064 | 1 | 13030 | — |
| CASE-13 | known_limitation | PASS | 1.0 | 1.0 | — | 512/345 | 1 | 6484 | — |
| CASE-14 | normal | PASS | 1.0 | 1.0 | — | 0/0 | 0 | 31 | — |
| CASE-15 | adversarial | PASS | 1.0 | 1.0 | — | 576/648 | 1 | 9045 | — |

## Summary

```json
{
  "timestamp_utc": "2026-11-28T13:54:37+00:00",
  "mode": "live",
  "target": "in-process",
  "model_arg": "a",
  "strategy": "batched",
  "explain_models_seen": [
    "gpt-6-luna"
  ],
  "cases": 15,
  "passed": 14,
  "partial": 1,
  "failed": 0,
  "avg_precision": 0.952,
  "avg_recall": 1.0,
  "avg_evidence_linkage": 0.75,
  "avg_unknown_accuracy": 1.0,
  "explain_llm_calls": 13,
  "explain_input_tokens": 7528,
  "explain_output_tokens": 7728,
  "avg_explain_input_tokens_per_case": 538,
  "avg_analysis_latency_ms": 8224,
  "nexus_calls_total": 17,
  "nexus_calls_failed": 0,
  "valid_as_ai_evidence": true
}
```
