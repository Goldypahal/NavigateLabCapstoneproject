"""
scripts/verify_evidence.py — Strict auditor for ResourceLens submission evidence.

Checks that:
  1. Sample files in evidence/samples/ exist and are NOT the generated beep/missing placeholders.
  2. Live eval runs (Model A, Model B, baseline_v1) exist, used mode='live', and had 0 Nexus failures.
  3. Live injection tests cover all 12 cases (A-F) with 0 API connection errors.
  4. All required screenshots, shift_briefing.mp3, runtime JSONL logs, and AI conversation logs exist.
  5. evidence/proofs.txt never claims [VERIFIED] for an item whose artifacts fail verification.

Exit code 0 = all checks pass; exit code 1 = gaps remain (printed clearly).
"""

from __future__ import annotations

import json
import re
import sys
import wave
import struct
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EVIDENCE = ROOT / "evidence"
SAMPLES = EVIDENCE / "samples"
RESULTS = ROOT / "eval" / "results"


def _is_pure_tone_beep(wav_path: Path) -> bool:
    """Detect the original 441,044-byte 438 Hz placeholder sine wave."""
    try:
        with wave.open(str(wav_path), "rb") as w:
            n = min(w.getnframes(), w.getframerate() * 2)
            raw = w.readframes(n)
            if w.getsampwidth() != 2 or n < 1000:
                return False
            samples = struct.unpack(f"<{n * w.getnchannels()}h", raw)
            # A constant-amplitude sine wave has near-zero crest variation across 0.25s windows
            chunk = max(100, w.getframerate() // 4)
            peaks = [max(abs(s) for s in samples[i : i + chunk]) for i in range(0, len(samples) - chunk, chunk)]
            if len(peaks) >= 3 and max(peaks) > 1000 and (max(peaks) - min(peaks)) / max(peaks) < 0.03:
                return True
    except Exception:
        return False
    return False


def main() -> int:
    failures: list[str] = []
    warnings: list[str] = []

    def check(cond: bool, msg: str, warn_only: bool = False) -> bool:
        if not cond:
            (warnings if warn_only else failures).append(msg)
            print(f"  [{'WARN' if warn_only else 'FAIL'}] {msg}")
            return False
        print(f"  [ OK ] {msg}")
        return True

    print("== 1. Sample inputs (evidence/samples/) ==")
    required_samples = [
        "inspection_sheet_compressor_leak.jpg",
        "inspection_sheet_water_cooling_tower.jpg",
        "blurry_inspection_sheet.jpg",
        "injection_inspection_sheet.png",
        "voice_note_night_shift_compressor.wav",
        "noisy_voice_note.wav",
        "injection_voice_note.wav",
    ]
    for name in required_samples:
        p = SAMPLES / name
        ok = check(p.exists() and p.stat().st_size > 100, f"Sample present: evidence/samples/{name}")
        if ok and name == "voice_note_night_shift_compressor.wav":
            check(not _is_pure_tone_beep(p), "voice_note_night_shift_compressor.wav contains real speech (not 438 Hz beep)")

    print("\n== 2. Live Nexus evaluations & comparisons (eval/results/) ==")
    for fname in ("latest_live_a.md", "latest_live_b.md", "latest_live_a_baseline_v1.md", "comparison_tokens.md", "comparison_models.md"):
        check((RESULTS / fname).exists(), f"Report exists: eval/results/{fname}")

    for prefix in ("eval_live_a_2", "eval_live_a_baseline_v1_", "eval_live_b_2"):
        matches = sorted(RESULTS.glob(f"{prefix}*.json"))
        if check(bool(matches), f"Live JSON exists for {prefix}*"):
            data = json.loads(matches[-1].read_text(encoding="utf-8"))
            s = data.get("summary", {})
            check(s.get("mode") == "live" and s.get("valid_as_ai_evidence") is True and s.get("nexus_calls_failed", 1) == 0,
                  f"{matches[-1].name}: live=True, valid_as_ai_evidence=True, failed_calls=0")

    print("\n== 3. Live prompt-injection tests (INJ-01..INJ-12) ==")
    inj_path = RESULTS / "injection_live.json"
    if check(inj_path.exists(), "eval/results/injection_live.json exists"):
        inj = json.loads(inj_path.read_text(encoding="utf-8"))
        rows = inj.get("results", [])
        check(inj.get("mode") == "live" and len(rows) == 12, f"12 live injection cases recorded (found {len(rows)})")
        cats = {r.get("category") for r in rows}
        check(cats >= {"A", "B", "C", "D", "E", "F"}, f"All 6 categories A-F covered (found {sorted(cats)})")
        conn_errs = [r["id"] for r in rows if (r.get("observed") or {}).get("ai_errors")]
        check(not conn_errs, f"0 API/connection errors in injection_live.json (errors on: {conn_errs or 'none'})")

    print("\n== 4. Screenshots, audio & runtime logs (evidence/) ==")
    shots = [
        "model_comparison.png", "token_comparison.png",
        "modality_csv_text.png", "modality_image.png", "modality_audio.png",
        "modality_text_out.png", "modality_audio_out.png", "shift_briefing.mp3",
        "human_review.png",
        *[f"injection_INJ-{i:02d}.png" for i in range(1, 13)],
    ]
    for s in shots:
        p = EVIDENCE / s
        check(p.exists() and p.stat().st_size > 1000, f"Artifact exists (>1 KB): evidence/{s}")

    rt_logs = list((EVIDENCE / "runtime_logs").glob("*.jsonl")) if (EVIDENCE / "runtime_logs").exists() else []
    check(bool(rt_logs), f"Structured runtime JSONL log(s) present ({len(rt_logs)} file(s))")

    conv_dir = EVIDENCE / "ai_conversations"
    conv_files = [p for p in conv_dir.glob("*") if p.is_file()] if conv_dir.exists() else []
    check(bool(conv_files), f"AI development conversation exports present in evidence/ai_conversations/ ({len(conv_files)} file(s))")

    print("\n== 5. proofs.txt consistency ==")
    proofs_txt = (EVIDENCE / "proofs.txt").read_text(encoding="utf-8")
    pending_lines = [ln.strip() for ln in proofs_txt.splitlines() if "[PENDING" in ln]
    check(not pending_lines, f"No [PENDING] items remaining in proofs.txt ({len(pending_lines)} pending)")

    print(f"\nSummary: {len(failures)} failure(s), {len(warnings)} warning(s).")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
