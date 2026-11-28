#!/usr/bin/env bash
# Produces every measured table the submission needs, from REAL Nexus calls.
# Prerequisites: backend/.env has a working key and model names (scripts/nexus_smoke_test.py passes),
# and the real photos / voice notes are in evidence/samples/ (see evidence/samples/README.md).
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== 1/6 Smoke test"
(cd backend && python ../scripts/nexus_smoke_test.py)

echo "== 2/6 Baseline strategy (v1), Model A"
python eval/run_eval.py --strategy baseline_v1 --model a
BASE=$(ls -t eval/results/eval_live_a_baseline_v1_*.json | head -1)

echo "== 3/6 Optimised strategy, Model A"
python eval/run_eval.py --model a
OPT_A=$(ls -t eval/results/eval_live_a_2*.json | head -1)

echo "== 4/6 Optimised strategy, Model B"
python eval/run_eval.py --model b
OPT_B=$(ls -t eval/results/eval_live_b_2*.json | head -1)

echo "== 5/6 Prompt-injection tests"
python eval/run_injection_tests.py

echo "== 6/6 Comparison tables"
python eval/compare_runs.py --kind tokens "$BASE" "$OPT_A"
python eval/compare_runs.py --kind models "$OPT_A" "$OPT_B"

echo
echo "Done. Paste eval/results/comparison_tokens.md, comparison_models.md and injection_live.md into PROMPTS.md,"
echo "and screenshot each table plus the /api/usage/summary page for evidence/."
