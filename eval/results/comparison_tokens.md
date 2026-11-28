## Token optimisation — baseline vs optimised (same 15-case eval set, real Nexus usage data)

| Metric | Baseline (v1) | Optimised | Change |
|---|---|---|---|
| Explain model(s) | gpt-6-luna | gpt-6-luna |  |
| Strategy | baseline_v1 | batched |  |
| Cases PASS / total | 13 / 15 | 14 / 15 |  |
| Explain LLM calls | 39 | 13 | -66.7% |
| Explain input tokens | 19888 | 7528 | -62.1% |
| Explain output tokens | 11207 | 7728 | -31.0% |
| Input tokens per analysed case | 1421 | 538 | -62.1% |
| Vision tokens (in/out) | 2115/1234 | 2115/1412 |  |
| STT calls | 1 | 1 | +0.0% |
| Avg analysis latency (ms) | 22781 | 8224 | -63.9% |
| Precision | 0.952 | 0.952 | +0.0% |
| Recall | 1.0 | 1.0 | +0.0% |
| Evidence linkage | 0.75 | 0.75 | +0.0% |
| Unknown-when-no-evidence accuracy | 1.0 | 1.0 | +0.0% |
| Run time (UTC) | 2026-11-28T14:02:20+00:00 | 2026-11-28T13:54:37+00:00 |  |

Source files: `eval_live_a_baseline_v1_20261128_193220.json`, `eval_live_a_20261128_192437.json`
