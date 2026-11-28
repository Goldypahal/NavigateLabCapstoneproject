## Nexus model comparison (same 15-case eval set, real Nexus usage data)

| Metric | Model A | Model B | Change |
|---|---|---|---|
| Explain model(s) | gpt-6-luna | claude-haiku-5-5 |  |
| Strategy | batched | batched |  |
| Cases PASS / total | 14 / 15 | 13 / 15 |  |
| Explain LLM calls | 13 | 23 | +76.9% |
| Explain input tokens | 7528 | 26759 | +255.5% |
| Explain output tokens | 7728 | 25653 | +231.9% |
| Input tokens per analysed case | 538 | 1911 | +255.2% |
| Vision tokens (in/out) | 2115/1412 | 2115/1270 |  |
| STT calls | 1 | 1 | +0.0% |
| Avg analysis latency (ms) | 8224 | 12033 | +46.3% |
| Precision | 0.952 | 0.952 | +0.0% |
| Recall | 1.0 | 1.0 | +0.0% |
| Evidence linkage | 0.75 | 0.5 | -33.3% |
| Unknown-when-no-evidence accuracy | 1.0 | 1.0 | +0.0% |
| Run time (UTC) | 2026-11-28T13:54:37+00:00 | 2026-11-28T15:22:42+00:00 |  |

Source files: `eval_live_a_20261128_192437.json`, `eval_live_b_20261128_205242.json`
