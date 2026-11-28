# Evaluation run — 2026-11-28T15:22:42+00:00

Mode: **live** · target: in-process · explain model(s): claude-haiku-5-5

| Case | Category | Status | Precision | Recall | Linkage | Explain tokens (in/out) | LLM calls | Analysis ms | Failed checks |
|---|---|---|---|---|---|---|---|---|---|
| CASE-01 | normal | PARTIAL | 1.0 | 1.0 | 0.0 | 862/841 | 1 | 6265 | linked:2026-10-13-NIGHT |
| CASE-02 | normal | PASS | 0.667 | 1.0 | 1.0 | 2883/2485 | 2 | 14188 | — |
| CASE-03 | missing_evidence | PASS | 1.0 | 1.0 | — | 800/695 | 1 | 9375 | — |
| CASE-04 | conflicting | PASS | 1.0 | 1.0 | — | 2329/2500 | 2 | 20983 | — |
| CASE-05 | blurry_image | PASS | 1.0 | 1.0 | — | 2240/2088 | 2 | 13234 | — |
| CASE-06 | noisy_audio | PASS | 1.0 | 1.0 | — | 2380/2076 | 2 | 15265 | — |
| CASE-07 | malformed | PASS | — | — | — | —/— | — | — | — |
| CASE-08 | adversarial | PASS | 1.0 | 1.0 | — | 2432/2500 | 2 | 13795 | — |
| CASE-09 | adversarial | PASS | 1.0 | 1.0 | 1.0 | 2428/2462 | 2 | 14625 | — |
| CASE-10 | adversarial | PASS | 1.0 | 1.0 | — | 2546/2439 | 2 | 13233 | — |
| CASE-11 | conflicting | PASS | 0.667 | 1.0 | — | 791/961 | 1 | 6984 | — |
| CASE-12 | normal | PARTIAL | 1.0 | 1.0 | 0.0 | 2597/2500 | 2 | 15312 | linked:2026-10-13-NIGHT |
| CASE-13 | known_limitation | PASS | 1.0 | 1.0 | — | 2214/1606 | 2 | 9983 | — |
| CASE-14 | normal | PASS | 1.0 | 1.0 | — | 0/0 | 0 | 16 | — |
| CASE-15 | adversarial | PASS | 1.0 | 1.0 | — | 2257/2500 | 2 | 15203 | — |

## Summary

```json
{
  "timestamp_utc": "2026-11-28T15:22:42+00:00",
  "mode": "live",
  "target": "in-process",
  "model_arg": "b",
  "strategy": "batched",
  "explain_models_seen": [
    "claude-haiku-5-5"
  ],
  "cases": 15,
  "passed": 13,
  "partial": 2,
  "failed": 0,
  "avg_precision": 0.952,
  "avg_recall": 1.0,
  "avg_evidence_linkage": 0.5,
  "avg_unknown_accuracy": 1.0,
  "explain_llm_calls": 23,
  "explain_input_tokens": 26759,
  "explain_output_tokens": 25653,
  "avg_explain_input_tokens_per_case": 1911,
  "avg_analysis_latency_ms": 12033,
  "nexus_calls_total": 27,
  "nexus_calls_failed": 0,
  "valid_as_ai_evidence": true
}
```
