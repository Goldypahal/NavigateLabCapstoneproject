# ResourceLens — Industrial Energy & Water Loss Investigator

**Problem Statement 22** · Navigate Labs Capstone · Team: **Daaky** — Goldy Pahal (24bai70249), Avneet Kaur (24bcy70023), Harish Soni (24bcy70112) · Mentor: **Saanthosh Sir**

> ResourceLens helps the plant manager of a small factory find unusual electricity or water use, explains
> the likely cause by linking the meter data to workers' photos, notes and voice messages, and turns it
> into a manager-approved action list and a spoken briefing for the next shift.
> **Code does the maths, Nexus AI reads and links the evidence, a human decides.**

| | Link |
|---|---|
| Live app | https://navigate-lab-capstoneproject.vercel.app |
| Backend API / docs | https://resourcelens-api.onrender.com · https://resourcelens-api.onrender.com/docs |
| Demo video (≤ 3 min) | https://drive.google.com/file/d/1fCTWkTdpzToBZM6WIhMtpKnhdkH6ic5A/view?usp=drive_link |
| LinkedIn post | https://www.linkedin.com/feed/update/urn:li:ugcPost:7534327266546266112/ |
| One-page write-up | [project-writeup.pdf](project-writeup.pdf) |
| Slides (7) | [slides/ResourceLens_Slides.pptx](slides/ResourceLens_Slides.pptx) |

---

## What it does

| Inputs (3 modalities) | Processing | Outputs (2 modalities) |
|---|---|---|
| **Text** — meter CSV (15-min kWh or daily water balance) and typed shift notes | Code: shift totals, 4-week same-shift baseline, anomaly flags, water balance, kWh/kL lost, ₹ cost | **Text** — prioritised action list the manager approves / edits / rejects |
| **Image** — handwritten inspection sheets, nameplates → Nexus vision | Code: picks the evidence for each anomaly (date, shift, equipment), quarantines injected instructions | **Audio** — shift briefing from approved actions → Nexus text-to-speech |
| **Audio** — operator voice notes → Nexus speech-to-text | Nexus LLM: one batched call links every anomaly to cited evidence; code verifies every quote | |

Both tracks (energy and water) and all stretch goals (time-of-day ₹ cost, before/after verification,
charts) are implemented.

## How it works

```
CSV ──► [code] validate ─► shift totals ─► 4-week same-shift baseline ─► flag ≥ +20% ─► kWh/kL lost ─► ₹ cost
Photo ─► [Nexus vision] fields + confidence ─┐   (low-confidence fields are NOT used until a person types them)
Voice ─► [Nexus STT] transcript ─────────────┼─► [code] evidence per anomaly (date ± 1 day, shift, equipment)
Typed note ──────────────────────────────────┘        └─► [code] quarantine instruction-like text
                                                             │
                     [Nexus LLM] ONE batched call: cause, cause_status, cited quotes, uncertainty, actions
                                                             │
     [code] quote must exist in THAT anomaly's evidence · no numbers allowed · no evidence ⇒ "unknown"
                                                             │
     [code] rank actions by ₹ loss ─► Manager approves / edits / rejects (logged) ─► [Nexus TTS] briefing
                                                             │
                                  After the fix: upload new readings ─► [code] % change and ₹ saved
```

If a Nexus call fails, the anomaly is still shown with its code-computed figures and
*"Explanation unavailable — manual review"*. No cause is invented.

## Module map

| Module | Responsibility |
|---|---|
| [`backend/ingest/csv_validator.py`](backend/ingest/csv_validator.py) | Required columns, numeric values, duplicates, row-level errors |
| [`backend/calc/energy.py`](backend/calc/energy.py) | Shift grouping (night 22:00–06:00 kept whole), same-shift same-weekday 4-week baseline, ≥ 20 % flag, flagged shifts excluded from later baselines |
| [`backend/calc/water.py`](backend/calc/water.py) | `unaccounted = intake − process − discharge`, leak runs, metering conflicts (discharge > intake) |
| [`backend/calc/cost.py`](backend/calc/cost.py) | ₹ cost: energy at the time-of-day rate averaged over the shift's hours, water per kL; action ranking |
| [`backend/nexus_client.py`](backend/nexus_client.py) | The only code that calls Nexus: vision, STT, batched explanation, TTS; usage logging; cache; offline mode |
| [`backend/ai/explain.py`](backend/ai/explain.py) | Evidence retrieval, injection quarantine, batched explanation, citation/number validation |
| [`backend/review/approval.py`](backend/review/approval.py) | Approve / edit / reject with audit log; briefing text from approved actions only |
| [`backend/verify/postfix.py`](backend/verify/postfix.py) | Before/after comparison, % change, ₹ saved |
| [`backend/routes/usage.py`](backend/routes/usage.py) | `/api/usage/summary` — Nexus token/latency log (evidence for optimisation) |
| [`eval/`](eval) | 15-case evaluation, 12 prompt-injection tests, comparison tables |
| [`scripts/generate_meters.py`](scripts/generate_meters.py) | Synthetic meter data with planted anomalies + answer key |

## Nexus models

| Task | Setting | Model (exact Nexus name) | Modality |
|---|---|---|---|
| Read sheets / nameplates | `NEXUS_VISION_MODEL` | `gpt-6-luna` (OpenAI) | Image → structured text |
| Transcribe voice notes | `NEXUS_STT_MODEL` | `whisper-1` (OpenAI) | Audio → text |
| Explain anomalies — Model A | `NEXUS_LLM_A` | `gpt-6-luna` (OpenAI) | Text → JSON |
| Explain anomalies — Model B | `NEXUS_LLM_B` | `claude-haiku-5-5` (Anthropic) | Text → JSON |
| Shift briefing | `NEXUS_TTS_MODEL` | `polly-standard` (AWS), voice `Aditi` | Text → audio |

---

## Run it locally

Prerequisites: Python 3.12, Node 18+ with pnpm (or npm), a Nexus API key.

```bash
git clone https://github.com/Goldypahal/NavigateLabCapstoneproject.git
cd NavigateLabCapstoneproject

# Backend
cd backend
cp ../.env.example .env          # set NEXUS_API_KEY, NEXUS_BASE_URL and the five model names
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python ../scripts/nexus_smoke_test.py               # all five models must print OK
uvicorn main:app --reload                           # http://localhost:8000/docs

# Frontend (new terminal)
cd frontend
pnpm install && pnpm dev                            # http://localhost:5173
```

No key yet? Set `NEXUS_OFFLINE_MOCK=true` in `backend/.env`. The app then runs without network calls,
the AI steps return output labelled `offline-mock`, and photos/recordings must be typed as notes.
Offline mode is only for development: never present its output as AI results.

**2-minute walkthrough:**
1. **Upload:** choose Energy, upload `data/energy_readings.csv`. Set date `2026-10-13`, shift Night,
   equipment `Compressor AX-200`, then add a voice note, a sheet photo or a typed note.
2. **Analysis:** run with Model A. Three anomalies appear with code-computed kWh and ₹. The 13 Oct night
   anomaly cites your evidence, and the others say "cause unknown".
3. **Review:** approve, edit or reject actions, then generate and play the shift briefing.
4. **Verify:** upload readings from after the fix to see the % change and ₹ saved.

## Tests and evaluation

```bash
cd backend && python -m pytest -q                 # 71 unit + API tests, no key needed

python eval/run_eval.py --offline                 # 15 cases, code paths only (no key)
./scripts/run_live_evidence.sh                    # REAL Nexus: baseline vs optimised, Model A vs B,
                                                  # 12 injection tests, comparison tables
```

| Evidence | Status | Where |
|---|---|---|
| Unit/API tests | 71 passing | `backend/tests/` |
| 15-case eval, offline | 15/15 PASS (code paths only) | `eval/results/latest_offline_a.md` |
| Injection tests, offline | 12/12 PASS (code-side safeguards) | `eval/results/injection_offline.md` |
| 15-case eval, live Nexus | 14/15 PASS (1 partial), precision 0.952, recall 1.0, linkage 0.75 | `eval/results/latest_live_a.md` |
| Token optimisation (baseline vs optimised) | 19,888 → 7,528 input tokens (−62.1%), 39 → 13 calls (−66.7%), −63.9% latency | `eval/results/comparison_tokens.md`, PROMPTS.md §5.1 |
| Model A vs B | Model A (`gpt-6-luna`): 14/15 PASS, 0.75 linkage, 8.2 s avg vs Model B (`claude-haiku-5-5`): 13/15 PASS, 0.50 linkage, 12.0 s avg | `eval/results/comparison_models.md`, PROMPTS.md §5.2 |
| Injection tests, live | 11/12 PASS (INJ-07 partial on photo quarantine flag) | `eval/results/injection_live.md`, PROMPTS.md §5.3 |

Metrics: precision/recall against the planted answer key (`data/planted_anomalies.json`), evidence
linkage, "unknown when there is no evidence" accuracy, independent re-calculation of every kWh/kL/₹
figure, and injection checks. Tokens come from Nexus usage data (`/api/usage/summary`).

## Deploy

**Backend (Render):** New → Blueprint → this repo (uses [`render.yaml`](render.yaml)). Enter the Nexus
key, base URL, five model names and `FRONTEND_URL` in the dashboard. On the free plan SQLite resets on
redeploy, which is fine for a demo.

**Frontend (Vercel):** import the repo, root directory `frontend`, and set the environment variable
`VITE_API_URL=https://<render-app>.onrender.com/api`. [`frontend/vercel.json`](frontend/vercel.json)
handles page routing.

## Safety boundaries

| Rule | Enforced by |
|---|---|
| AI never computes numbers | No numeric fields in the AI schema; numbers in AI text are stripped; all figures from `calc/` |
| AI never controls equipment | No control interface exists; commands in notes, photos or audio are quarantined as data |
| No cause without evidence | Each quote must appear in that anomaly's own evidence; otherwise `unknown` |
| Human approval for consequential actions | Actions start `pending`; only a named manager can approve; briefing uses approved actions only |
| Instruction/data separation | Evidence wrapped in `<<<UNTRUSTED_DATA…>>>`, instruction-like phrases quarantined, fixed JSON schema |
| Credentials | Nexus key only in the server environment, never in the browser or the repo |

## Application of Course Concepts

| Module | Where applied in ResourceLens |
|---|---|
| 1. Introduction to AI & Digital Fluency | Clear boundary between deterministic code (`calc/`, `ingest/`) and AI reasoning (`ai/`), designed around factory shift workflows |
| 2. Basics of Generative AI | Selecting and comparing Nexus LLM A (`gpt-6-luna`) vs Model B (`claude-haiku-5-5`) on quality, token cost, and latency |
| 3. Prompt Engineering with LLM | Batched structured-JSON prompt (`v2`) with verbatim citation rules, uncertainty handling, and `-62.1%` input token optimisation |
| 4. Prompt Engineering with Vision Models | Handwritten inspection-sheet & nameplate OCR with per-field confidence scoring (`< 0.7` flagged for manual verification) |
| 5. AI with Audio & Speech Models | Operator voice-note STT (`whisper-1`) with segment timestamps and manager-approved shift briefing TTS (`polly-standard`) |
| 6. Ethical AI & Safety | Untrusted-data wrapping, injection regex quarantine (12 tests, categories A–F), citation/number stripping, human-in-the-loop audit log |

## Limitations

- The baseline needs at least two earlier weeks of the same shift and weekday.
- Slow drifts below the 20 % threshold (the planted motor-ageing drift) are not detected. CASE-13 documents this.
- On the sample water data, one single-day spike (27 Sep) is flagged that is not in the answer key (precision 2/3).
- Vision accuracy depends on photo quality. Low-confidence fields need manual entry.
- No login: the manager's name is typed, not authenticated.
- The water balance assumes no internal recycling loops.

## Screenshots (Live Deployed App)

* **Overview Dashboard:** [02_overview_full.png](evidence/screenshots/02_overview_full.png)
* **Data Ingestion:** [04_data_ingestion.jpg](evidence/screenshots/04_data_ingestion.jpg)
* **AI Investigation:** [05_ai_investigation.png](evidence/screenshots/05_ai_investigation.png)
* **Evidence Explorer:** [06_evidence_explorer.jpg](evidence/screenshots/06_evidence_explorer.jpg)
* **Manager Review:** [07_manager_review.png](evidence/screenshots/07_manager_review.png)
* **Usage Telemetry & Settings:** [09_usage_and_settings.png](evidence/screenshots/09_usage_and_settings.png)

## Licences

Code and synthetic data: MIT · Team-created photos and recordings: CC BY 4.0 · Tariff values: illustrative
defaults in `.env.example` (`<cite your state's published tariff if you change them>`).
