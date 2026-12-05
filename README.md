# ResourceLens

**Industrial Energy & Water Loss Investigation Platform**

[![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.162.0-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Tests](https://img.shields.io/badge/Tests-128%20Passing-2EA44F?style=flat-square)](backend/tests/)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](#licensing)

ResourceLens is an industrial utility diagnostics platform that enables plant managers to detect anomalous electricity and water consumption, correlate meter telemetry with multimodal floor evidence (inspection-sheet photos, equipment nameplates, operator voice notes, and shift logs), and convert findings into manager-approved corrective actions and spoken shift briefings.

The system enforces a strict architectural boundary between deterministic engineering calculations and generative AI reasoning: **code performs all arithmetic, Nexus AI synthesizes and links evidence, and a human manager authorizes every action.**

---

## Table of Contents

- [Project Resources](#project-resources)
- [System Architecture](#system-architecture)
- [Core Capabilities](#core-capabilities)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Model Configuration](#model-configuration)
- [Local Setup](#local-setup)
- [Testing and Evaluation](#testing-and-evaluation)
- [Safety and Security Boundaries](#safety-and-security-boundaries)
- [Deployment](#deployment)
- [Application Showcase](#application-showcase)
- [Known Limitations](#known-limitations)
- [Project Context and Team](#project-context-and-team)
- [Licensing](#licensing)

---

## Project Resources

| Resource | Location |
|---|---|
| Live Application | https://navigate-lab-capstoneproject.vercel.app |
| Backend API & Swagger Docs | https://resourcelens-api.onrender.com · https://resourcelens-api.onrender.com/docs |
| Video Walkthrough | https://drive.google.com/file/d/1fCTWkTdpzToBZM6WIhMtpKnhdkH6ic5A/view?usp=drive_link |
| LinkedIn Showcase | https://www.linkedin.com/feed/update/urn:li:ugcPost:7534327266546266112/ |
| Executive Write-Up | [project-writeup.pdf](project-writeup.pdf) |
| Presentation Deck | [slides/ResourceLens_Slides.pptx](slides/ResourceLens_Slides.pptx) |
| Architecture & Design | [DESIGN.md](DESIGN.md) · [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) |
| Prompt Engineering Log | [PROMPTS.md](PROMPTS.md) · [AI_USAGE.md](AI_USAGE.md) |

---

## System Architecture

ResourceLens separates deterministic anomaly detection from multimodal AI interpretation so that financial and consumption figures are always reproducible, auditable, and immune to hallucination.

```mermaid
flowchart TD
    A["Meter CSV (15-min kWh / Daily Water)"] --> B["Deterministic Validator & Calc Engine"]
    B --> C["4-Week Same-Shift Baseline & Water Balance"]
    C --> D["Anomaly Flags (>= 20% Deviation) & INR Cost"]

    E["Inspection Photos & Nameplates"] --> F["Nexus Vision OCR + Confidence Score"]
    G["Operator Voice Notes"] --> H["Nexus Speech-to-Text (STT)"]
    I["Typed Shift Logs"] --> J["Evidence Matcher & Injection Quarantine"]
    F --> J
    H --> J

    D --> K["Batched Nexus LLM Synthesis"]
    J --> K
    K --> L["Citation & Number Stripping Validator"]
    L --> M["Manager Review Queue (Approve / Edit / Reject)"]
    M --> N["Nexus Text-to-Speech Shift Briefing"]
    M --> O["Post-Fix Verification (% Change & INR Saved)"]
```

If any Nexus AI endpoint is unavailable or fails validation, anomalies remain visible with their code-computed kWh, kL, and INR impact alongside `"Explanation unavailable - manual review"`.

---

## Core Capabilities

| Layer | Inputs | Deterministic Processing | AI-Assisted Processing | Outputs |
|---|---|---|---|---|
| **Energy Track** | 15-minute interval meter CSVs | Shift aggregation (preserving 22:00-06:00 night shifts), 4-week same-shift same-weekday baseline, >= 20% anomaly flagging, time-of-day tariff costing | Batched root-cause synthesis with verbatim evidence citation | Ranked anomaly list with kWh and INR loss |
| **Water Track** | Daily intake, process, and discharge CSVs | Water balance (`unaccounted = intake - process - discharge`), consecutive leak-run detection, metering conflict flags (`discharge > intake`) | Correlates meter anomalies with operator reports | Leak diagnostics and per-kL INR loss |
| **Multimodal Evidence** | Inspection-sheet photos, nameplates, voice recordings, typed notes | Date/shift/equipment window matching, regex-based prompt-injection quarantine, low-confidence OCR gating (`< 0.7`) | Vision OCR extraction and Whisper STT transcription | Verified evidence snippets linked per anomaly |
| **Governance & Output** | Manager decisions and post-fix meter CSVs | Immutable approval audit log, before/after percentage change and INR savings calculation | Polly TTS shift briefing generated exclusively from approved actions | Approved action plan and audio shift briefing |

Both utility tracks (Energy and Water) and all stretch objectives (time-of-day tariff costing, post-fix verification, and interactive telemetry charts) are fully implemented.

---

## Technology Stack

| Component | Technologies |
|---|---|
| **Backend API** | Python 3.12, FastAPI 0.162, Uvicorn, SQLAlchemy 2.1, Pydantic 2.14, SQLite |
| **Analytics & Validation** | Pandas 3.1, NumPy 2.5, SciPy 1.18, Pillow 12.3 |
| **Frontend Client** | React 18.3, Vite 5.3, React Router 6, Tailwind CSS 3.4, Recharts 2.12, Axios, Lucide React |
| **AI Gateway (Nexus)** | OpenAI (`gpt-6-luna`, `whisper-1`), Anthropic (`claude-haiku-5-5`), AWS (`polly-standard`) |
| **Testing & Tooling** | Pytest 9.1, Pytest-Asyncio, Rich, Typer, FPDF2 |
| **Hosting** | Render (Backend Blueprint), Vercel (Frontend SPA) |

---

## Repository Structure

| Path | Responsibility |
|---|---|
| [`backend/main.py`](backend/main.py) | FastAPI application entry point, CORS configuration, router mounting, health and threshold endpoints |
| [`backend/ingest/csv_validator.py`](backend/ingest/csv_validator.py) | Schema validation, numeric coercion, duplicate detection, and row-level error reporting |
| [`backend/calc/energy.py`](backend/calc/energy.py) | Shift grouping, 4-week same-shift same-weekday baseline calculation, >= 20% flagging, and baseline exclusion of prior anomalies |
| [`backend/calc/water.py`](backend/calc/water.py) | Daily water balance computation, multi-day leak-run detection, and metering conflict detection |
| [`backend/calc/cost.py`](backend/calc/cost.py) | Time-of-day energy tariff averaging, water per-kL costing, and INR-impact action ranking |
| [`backend/nexus_client.py`](backend/nexus_client.py) | Centralized Nexus gateway client (vision, STT, batched LLM, TTS), response caching, usage logging, and offline mock mode |
| [`backend/ai/explain.py`](backend/ai/explain.py) | Evidence retrieval, prompt-injection quarantine, batched explanation orchestration, and citation/number validation |
| [`backend/review/approval.py`](backend/review/approval.py) | Manager approve/edit/reject workflow, audit logging, and briefing text assembly from approved actions only |
| [`backend/verify/postfix.py`](backend/verify/postfix.py) | Post-fix baseline comparison, percentage reduction, and INR savings verification |
| [`backend/routes/usage.py`](backend/routes/usage.py) | `/api/usage/summary` telemetry endpoint for token and latency auditing |
| [`frontend/`](frontend/) | React + Vite single-page application |
| [`eval/`](eval/) | 15-case evaluation harness, 12 prompt-injection tests, and live/offline benchmark reports |
| [`scripts/generate_meters.py`](scripts/generate_meters.py) | Synthetic meter dataset generator with planted anomalies and ground-truth answer key |

---

## Model Configuration

| Task | Environment Variable | Model Identifier | Modality |
|---|---|---|---|
| Inspection Sheet & Nameplate OCR | `NEXUS_VISION_MODEL` | `gpt-6-luna` (OpenAI) | Image to structured text |
| Voice Note Transcription | `NEXUS_STT_MODEL` | `whisper-1` (OpenAI) | Audio to text |
| Anomaly Explanation (Model A) | `NEXUS_LLM_A` | `gpt-6-luna` (OpenAI) | Text to JSON |
| Anomaly Explanation (Model B) | `NEXUS_LLM_B` | `claude-haiku-5-5` (Anthropic) | Text to JSON |
| Shift Briefing Synthesis | `NEXUS_TTS_MODEL` | `polly-standard` (AWS, voice `Aditi`) | Text to audio |

---

## Local Setup

### Prerequisites

- Python 3.12
- Node.js 18+ with `pnpm` (or `npm`)
- Nexus API key (optional for offline development)

### Installation and Startup

```bash
git clone https://github.com/Goldypahal/NavigateLabCapstoneproject.git
cd NavigateLabCapstoneproject
```

**1. Backend (macOS / Linux):**

```bash
cd backend
cp ../.env.example .env          # Configure NEXUS_API_KEY, NEXUS_BASE_URL, and model names
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python ../scripts/nexus_smoke_test.py
uvicorn main:app --reload        # API available at http://localhost:8000/docs
```

**1. Backend (Windows PowerShell):**

```powershell
cd backend
Copy-Item ..\.env.example .env   # Configure NEXUS_API_KEY, NEXUS_BASE_URL, and model names
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python ..\scripts\nexus_smoke_test.py
uvicorn main:app --reload        # API available at http://localhost:8000/docs
```

**2. Frontend (separate terminal):**

```bash
cd frontend
pnpm install
pnpm dev                         # UI available at http://localhost:5173
```

### Offline Development Mode

To run the application without external network calls, set `NEXUS_OFFLINE_MOCK=true` in `backend/.env`. All AI endpoints will return deterministic placeholders tagged `offline-mock`, and image/audio inputs must be entered as typed notes. Offline mode is strictly for local development and testing.

### Verification Walkthrough

1. **Ingest:** Select the **Energy** track and upload `data/energy_readings.csv`. Set date `2026-10-13`, shift `Night`, equipment `Compressor AX-200`, and attach an inspection photo, voice note, or typed shift note.
2. **Analyze:** Run analysis with Model A (`gpt-6-luna`). Three anomalies are flagged with code-computed kWh and INR impact. The October 13 night anomaly cites the attached evidence; uncorroborated anomalies report `"unknown"` cause.
3. **Review:** Approve, edit, or reject the proposed actions as a named manager, then generate and play the synthesized shift briefing.
4. **Verify:** Upload post-fix meter readings to compute the realized percentage change and INR savings.

---

## Testing and Evaluation

### Running Tests and Benchmarks

```bash
# Unit, integration, regression, system, and UAT suite (offline, no API key required)
cd backend && python -m pytest -q

# 15-case offline evaluation suite (deterministic code paths)
python eval/run_eval.py --offline

# Live Nexus benchmark suite (token optimization, Model A vs B, 12 injection tests)
./scripts/run_live_evidence.sh
```

### Verification Summary

| Suite | Result | Reference |
|---|---|---|
| Backend Pytest Suite | 128 passed (unit, API, integration, regression, system, UAT) | [`backend/tests/`](backend/tests/) |
| 15-Case Offline Evaluation | 15/15 PASS (code paths only) | [`eval/results/latest_offline_a.md`](eval/results/latest_offline_a.md) |
| Offline Injection Suite | 12/12 PASS (code-side safeguards) | [`eval/results/injection_offline.md`](eval/results/injection_offline.md) |
| 15-Case Live Nexus Evaluation | 14/15 PASS (1 partial), Precision 0.952, Recall 1.0, Linkage 0.75 | [`eval/results/latest_live_a.md`](eval/results/latest_live_a.md) |
| Live Injection Suite | 11/12 PASS across categories A-F (INJ-07 partial on photo quarantine flag) | [`eval/results/injection_live.md`](eval/results/injection_live.md) |

### Token Optimization & Model Comparison

Measured on the 15-case evaluation set using live Nexus telemetry (`/api/usage/summary`):

| Comparison | Key Findings | Report |
|---|---|---|
| **Baseline (`v1`) vs. Batched (`v2`)** | Input tokens reduced from `19,888` to `7,528` (`-62.1%`); LLM calls reduced from `39` to `13` (`-66.7%`); average latency reduced from `22,781 ms` to `8,224 ms` (`-63.9%`) | [`eval/results/comparison_tokens.md`](eval/results/comparison_tokens.md) |
| **Model A (`gpt-6-luna`) vs. Model B (`claude-haiku-5-5`)** | Model A: 14/15 PASS, 0.75 evidence linkage, `8.2 s` avg latency vs. Model B: 13/15 PASS, 0.50 evidence linkage, `12.0 s` avg latency | [`eval/results/comparison_models.md`](eval/results/comparison_models.md) |

Evaluation metrics include precision and recall against the ground-truth key ([`data/planted_anomalies.json`](data/planted_anomalies.json)), evidence linkage accuracy, `"unknown"` calibration when evidence is absent, independent recomputation of all kWh/kL/INR values, and prompt-injection resilience.

---

## Safety and Security Boundaries

| Guardrail | Enforcement Mechanism |
|---|---|
| **Zero AI Arithmetic** | The AI response schema contains no numeric fields; any numbers generated in AI text are stripped; all figures originate from `backend/calc/`. |
| **No Equipment Actuation** | No machine-control interfaces exist in the codebase; imperative commands in notes, photos, or audio are quarantined as untrusted data. |
| **Evidence-Gated Attribution** | Every cited quote must match verbatim within that specific anomaly's matched evidence window; otherwise the cause is marked `unknown`. |
| **Human-in-the-Loop Approval** | All recommended actions initialize as `pending`; only a named manager can approve, edit, or reject; audio briefings include approved actions only. |
| **Instruction / Data Separation** | Evidence payloads are wrapped in `<<<UNTRUSTED_DATA...>>>` delimiters, instruction-like phrases are quarantined via regex, and outputs are constrained to a fixed JSON schema. |
| **Credential Isolation** | Nexus API keys reside exclusively in server environment variables and are never exposed to the browser or committed to source control. |

---

## Deployment

### Backend (Render)

1. In the Render dashboard, select **New -> Blueprint** and connect this repository (configured via [`render.yaml`](render.yaml)).
2. Provide `NEXUS_API_KEY`, `NEXUS_BASE_URL`, the five model environment variables, and `FRONTEND_URL` in the Render environment settings.
3. Note: On the Render free tier, the SQLite database resets upon redeploy.

### Frontend (Vercel)

1. Import this repository into Vercel with the root directory set to `frontend`.
2. Set `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
3. SPA routing is configured via [`frontend/vercel.json`](frontend/vercel.json).

---

## Application Showcase

![ResourceLens Overview Dashboard](evidence/screenshots/02_overview_full.png)

| View | Screenshot |
|---|---|
| Overview Dashboard (Top) | [01_overview_top.jpg](evidence/screenshots/01_overview_top.jpg) |
| Energy Intelligence | [03_energy_intelligence.png](evidence/screenshots/03_energy_intelligence.png) |
| Data Ingestion | [04_data_ingestion.jpg](evidence/screenshots/04_data_ingestion.jpg) |
| AI Investigation | [05_ai_investigation.png](evidence/screenshots/05_ai_investigation.png) |
| Evidence Explorer | [06_evidence_explorer.jpg](evidence/screenshots/06_evidence_explorer.jpg) |
| Manager Review | [07_manager_review.png](evidence/screenshots/07_manager_review.png) |
| Post-Fix Verification | [08_post_fix_verification.png](evidence/screenshots/08_post_fix_verification.png) |
| Usage Telemetry & Settings | [09_usage_and_settings.png](evidence/screenshots/09_usage_and_settings.png) |

---

## Known Limitations

- **Baseline History Requirement:** Same-shift, same-weekday baseline calculation requires at least two prior weeks of historical readings.
- **Gradual Drift Sensitivity:** Slow consumption drifts below the `20%` threshold (such as the planted motor-aging drift in `CASE-13`) are not flagged by the threshold detector.
- **Single-Day Water Spikes:** On the sample water dataset, one isolated single-day spike (September 27) is flagged outside the planted answer key (`precision: 2/3`).
- **OCR Image Quality:** Vision extraction accuracy depends on photo legibility; fields below the `0.7` confidence threshold are withheld pending manual verification.
- **Authentication:** Manager identity is recorded as a typed name in the audit log without SSO/session authentication.
- **Water Balance Assumptions:** The water balance model assumes no un-metered internal recycling loops.

---

## Project Context and Team

**Navigate Labs Capstone — Problem Statement 22**  
**Team Daaky:** Goldy Pahal (`24bai70249`), Avneet Kaur (`24bcy70023`), Harish Soni (`24bcy70112`)  
**Mentor:** Saanthosh Sir

| Course Module | Implementation in ResourceLens |
|---|---|
| **1. Introduction to AI & Digital Fluency** | Deterministic/AI separation (`calc/` and `ingest/` vs. `ai/`) aligned to factory shift workflows |
| **2. Basics of Generative AI** | Empirical benchmarking of `gpt-6-luna` vs. `claude-haiku-5-5` across accuracy, token cost, and latency |
| **3. Prompt Engineering with LLMs** | Batched structured-JSON prompting (`v2`) with verbatim citation rules and `-62.1%` input token optimization |
| **4. Prompt Engineering with Vision Models** | Handwritten inspection-sheet and nameplate OCR with per-field confidence gating (`< 0.7`) |
| **5. AI with Audio & Speech Models** | Operator voice-note STT (`whisper-1`) and manager-approved shift briefing TTS (`polly-standard`) |
| **6. Ethical AI & Safety** | Untrusted-data delimiters, regex injection quarantine (12-test suite across categories A-F), number stripping, and human-in-the-loop audit logging |

---

## Licensing

- **Source Code & Synthetic Datasets:** MIT License
- **Team-Created Photos & Audio Recordings:** CC BY 4.0
- **Tariff Defaults:** Illustrative defaults configured in [`.env.example`](.env.example)
