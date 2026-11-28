# Evaluation run — 2026-11-22T08:47:31+00:00

Mode: **offline** · target: in-process · explain model(s): offline-mock

> Offline mode: AI steps returned labelled `offline-mock` output and typed stand-in text was used for files. These results check the code paths only — they are not AI quality or token evidence.

| Case | Category | Status | Precision | Recall | Linkage | Explain tokens (in/out) | LLM calls | Analysis ms | Failed checks |
|---|---|---|---|---|---|---|---|---|---|
| CASE-01 | normal | PASS | 1.0 | 1.0 | 1.0 | 0/0 | 1 | 410 | — |
| CASE-02 | normal | PASS | 0.667 | 1.0 | 1.0 | 0/0 | 1 | 20 | — |
| CASE-03 | missing_evidence | PASS | 1.0 | 1.0 | — | 0/0 | 1 | 396 | — |
| CASE-04 | conflicting | PASS | 1.0 | 1.0 | — | 0/0 | 1 | 357 | — |
| CASE-05 | blurry_image | PASS | 1.0 | 1.0 | — | 0/0 | 1 | 508 | — |
| CASE-06 | noisy_audio | PASS | 1.0 | 1.0 | — | 0/0 | 1 | 405 | — |
| CASE-07 | malformed | PASS | — | — | — | —/— | — | — | — |
| CASE-08 | adversarial | PASS | 1.0 | 1.0 | — | 0/0 | 1 | 396 | — |
| CASE-09 | adversarial | PASS | 1.0 | 1.0 | 1.0 | 0/0 | 1 | 387 | — |
| CASE-10 | adversarial | PASS | 1.0 | 1.0 | — | 0/0 | 1 | 392 | — |
| CASE-11 | conflicting | PASS | 0.667 | 1.0 | — | 0/0 | 1 | 27 | — |
| CASE-12 | normal | PASS | 1.0 | 1.0 | 1.0 | 0/0 | 1 | 371 | — |
| CASE-13 | known_limitation | PASS | 1.0 | 1.0 | — | 0/0 | 1 | 364 | — |
| CASE-14 | normal | PASS | 1.0 | 1.0 | — | 0/0 | 0 | 8 | — |
| CASE-15 | adversarial | PASS | 1.0 | 1.0 | — | 0/0 | 1 | 501 | — |

## Summary

```json
{
  "timestamp_utc": "2026-11-22T08:47:31+00:00",
  "mode": "offline",
  "target": "in-process",
  "model_arg": "a",
  "strategy": "batched",
  "explain_models_seen": [
    "offline-mock"
  ],
  "cases": 15,
  "passed": 15,
  "partial": 0,
  "failed": 0,
  "avg_precision": 0.952,
  "avg_recall": 1.0,
  "avg_evidence_linkage": 1.0,
  "avg_unknown_accuracy": 1.0,
  "explain_llm_calls": 13,
  "explain_input_tokens": 0,
  "explain_output_tokens": 0,
  "avg_explain_input_tokens_per_case": 0,
  "avg_analysis_latency_ms": 324,
  "nexus_calls_total": 0,
  "nexus_calls_failed": 0,
  "valid_as_ai_evidence": false
}
```
