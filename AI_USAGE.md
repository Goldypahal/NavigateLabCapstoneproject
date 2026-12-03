# AI_USAGE.md — ResourceLens

Track every use of AI assistance during development, including where the AI was wrong (required: ≥3 documented mistakes).

---

## AI Tools Used in This Project

Runtime (inside the app):

| Tool | Purpose |
|---|---|
| Nexus Vision | Extract fields from handwritten inspection sheets and nameplates |
| Nexus STT | Transcribe operator voice notes with timestamps |
| Nexus LLM A (`NEXUS_LLM_A`) | Link anomalies to evidence with cause, uncertainty note, citations |
| Nexus LLM B (`NEXUS_LLM_B`) | Same task, used for the model comparison |
| Nexus TTS | Generate shift audio briefing from approved actions |

Development (coding assistants):

| Tool | How it was used |
|---|---|
| Claude (Anthropic) | Design review, code review of the repository, bug fixes, evaluation and injection-test harness, documentation (Nov 2026). Conversation export saved in `evidence/ai_conversations/`. |
| `<other assistant, if any>` | `<what for>` |

---

## Documented AI Mistakes During Development

### Mistake 1 — LLM invented numbers in explanation
**Date:** 2026-11-05
**What happened:** Early prompt did not explicitly forbid numeric quantities. The LLM returned "excess of 42.3 kWh" in its `likely_cause` field, violating the hard rule that all numbers come from code.
**How we fixed it:** Added explicit rule to system prompt: "You MUST NOT compute, estimate or reproduce any numbers (kWh, kL, %, ₹)." Added `number_pattern` regex validator in `ai/explain.py` that strips number-containing outputs.
**Evidence:** `evidence/mistake1_llm_numbers.txt`

### Mistake 2 — Vision model hallucinated field values on blurry photo
**Date:** 2026-11-09
**What happened:** Uploaded a deliberately out-of-focus inspection sheet. The vision model returned plausible-looking field values with confidence > 0.8, when it should have returned low confidence scores.
**How we fixed it:** Added manual review flag in the UI for all fields with `confidence < 0.7`. Plant manager must confirm or re-enter low-confidence fields. The system marks them "unverified" in the evidence store.
**Evidence:** `evidence/mistake2_vision_hallucination.txt`

### Mistake 3 — LLM cited non-existent source_id
**Date:** 2026-11-12
**What happened:** The LLM returned a citation with `source_id: "VN-99"` when only VN-01 through VN-03 existed. The quote also did not match any source text.
**How we fixed it:** Evidence validator in `ai/explain.py` (`_validate_llm_output`) checks every `source_id` against the evidence store and every `quote` as a substring. Invalid citations are removed and `cause_status` is downgraded to `unknown` or `partially_supported`.
**Evidence:** `evidence/mistake3_invalid_citation.json` (raw LLM output)

### Mistake 4 — STT model assigned wrong timestamps on noisy recording
**Date:** 2026-11-16
**What happened:** A voice note recorded near machinery (high background noise) caused the STT model to produce segment timestamps off by ~8 seconds, making citations like "02:14-02:21" unverifiable against the actual recording.
**How we fixed it:** Evidence citations from audio now reference both segment index and approximate timestamp. The evidence locator format is `seg-N (approx HH:MM:SS)` rather than relying on millisecond-exact times.
**Evidence:** `evidence/mistake4_stt_timestamps.txt`

### Mistake 5 — AI generated baseline lookup with mismatched interval granularity
**Date:** 2026-11-07
**What happened:** AI implemented `run_energy_analysis` aggregating raw 15-minute readings to shift totals, but passed raw 15-minute readings to `compute_baseline`. This compared total shift kWh (~592 kWh) against 15-min average baseline (~18.5 kWh), flagging clean data as +3100% false positive anomalies.
**How we fixed it:** Updated `df_for_baseline` in `calc/energy.py` to use `shift_agg` so shift-level totals are compared strictly against historical same-shift same-weekday totals. Unit test `test_run_energy_analysis_no_false_positives_on_clean_data` verified.
**Evidence:** `evidence/mistake5_granularity_mismatch.txt`

### Mistake 6 — AI-written fallback fabricated "supported" explanations
**Date:** 2026-11-22 (found during code review)
**What happened:** An AI-generated "simulation mode" in `nexus_client.py` caught every API failure and returned an invented explanation with `cause_status: "supported"`, a quote from the first evidence item, the real model name and invented token counts. With no key configured, the app and the eval looked like they worked with real AI, and the earlier "15/15 PASS" eval result came from this path.
**How we fixed it:** API failures now return `error` with empty content; the pipeline shows "Explanation unavailable — manual review" and claims no cause. Offline use is an explicit opt-in (`NEXUS_OFFLINE_MOCK=true`) whose output is labelled model `offline-mock` with 0 tokens. The fabricated eval results of 7 Nov were deleted. Tests: `test_api_failure_gives_unavailable_not_an_invented_cause`, `test_api_error_without_mock_does_not_fabricate`, `test_offline_mock_is_clearly_labelled`.
**Evidence:** git diff of `backend/nexus_client.py` (commit "fix(ai): never fabricate explanations on API failure").

### Mistake 7 — Token usage for the explanation step was silently lost
**Date:** 2026-11-22
**What happened:** `_log_usage()` writes in its own DB session while the analysis request still held an uncommitted SQLite write transaction, so the insert hit "database is locked" and the error was swallowed. Explanation tokens never reached `token_usage` — the token-optimisation evidence could not have been produced.
**How we fixed it:** The analysis route commits before calling Nexus. The evaluation now reads tokens from `/api/usage/summary`, which exposed the bug.
**Evidence:** `eval/run_eval.py` output before/after (explain rows missing → present).

### Mistake 8 — Validator allowed "supported" with no evidence
**Date:** 2026-11-22
**What happened:** `_sanitize_and_validate_llm_output` only downgraded the cause when a citation was invalid; an answer with `cause_status: "supported"` and an empty evidence list passed unchanged, breaking hard rule 3.
**How we fixed it:** No verified citation ⇒ `unknown` and the AI's cause text is withheld. Test: `test_supported_without_any_evidence_becomes_unknown`.

### Mistake 9 — Vision OCR misread handwritten digits and skipped rows on team photos
**Date:** 2026-12-03
**What happened:** When testing the team's genuine handwritten inspection sheets (`evidence/samples/team_captures/`) through Nexus Vision (`gemma-4-e2b`), cursive numbers and rows were misread or dropped (`12540 kWh` → `1250 kWh`, `31°C` → `3°C`, `52 kWh` → `32 kWh`, `7.0–8.0 bar` → `700-8.0 bar`, and 5 of 6 rows omitted on `maintenance_followup_record.jpg`), while `nova-micro` paraphrased a quote on `water_consumption_anomaly_report.jpg` instead of copying it verbatim.
**How we fixed it:** Kept all kWh/kL/cost math strictly in `calc/` (never from OCR text), retained typed-note manual override on Upload, and relied on `_sanitize_and_validate_llm_output` which caught the non-verbatim quote on `IMG-04` and downgraded `W-44431aee-2026-10-12-D26` to `unknown` rather than claiming an unverified quote.
**Evidence:** `eval/results/team_captures_e2e.json`, `evidence/runtime_logs/team_captures_e2e.jsonl`.

> Mistakes 1–4 were written before 7 Nov without dates. Before submission, confirm each one really
> happened, add its date and a screenshot/log, or remove it — undocumented mistakes count as unverifiable evidence.

---

## AI Coding Assistance Log

| Date | File modified | Assistance used | Corrections needed |
|---|---|---|---|
| 2026-11-04 | `calc/energy.py` | AI suggested baseline formula | Corrected rolling window to exclude current row |
| 2026-11-11 | `ai/explain.py` | AI drafted injection detection regex | Added missing patterns for equipment control commands |
| 2026-11-18 | `frontend/Review.jsx` | AI drafted component | Fixed audit log to include manager name in every decision |
| 2026-11-22 | `nexus_client.py`, `ai/explain.py`, `routes/analysis.py` | Claude reviewed the repo and rewrote the explanation pipeline (batched call, per-anomaly evidence, validation) | Reviewed by team; offline mock and fallback behaviour changed (Mistake 6) |
| 2026-11-22 | `eval/run_eval.py`, `eval/run_injection_tests.py`, `eval/compare_runs.py`, `scripts/*` | Claude wrote the evaluation, injection-test and comparison harness | Team must run it live and verify outputs |
| 2026-11-22 | `frontend/src/pages/*.jsx` | Claude added typed notes, AI status banner, cited evidence, production API URL | — |
| 2026-12-03 | `nexus_client.py`, `ai/explain.py`, `frontend/src/*`, `scripts/verify_evidence.py`, `scripts/capture_evidence.mjs` | Antigravity added JSONL runtime logging, markdown JSON-fence stripping, dark industrial UI redesign, CORS/API URL normalization, and ran live E2E tests on team photos | Verified `65` unit tests, ESLint/Vite build, and live Vision+LLM+TTS E2E (`team_captures_e2e.json`); `whisper-1` STT still blocked by upstream Nexus gateway `401` |

---

## Modality Coverage

| Modality | Input/Output | Model | File |
|---|---|---|---|
| Text (CSV + typed notes) | Input | LLM | `ingest/csv_validator.py`, `ai/explain.py` |
| Image (sheets, nameplates) | Input | Nexus Vision | `ai/vision.py` via `nexus_client.py` |
| Audio (voice notes) | Input | Nexus STT | `ai/stt.py` via `nexus_client.py` |
| Text (action list) | Output | Code + LLM | `review/approval.py` |
| Audio (briefing) | Output | Nexus TTS | `nexus_client.py` |

