"""
scripts/nexus_smoke_test.py — check your Nexus key, base URL and the five model names in backend/.env.

  cd backend && python ../scripts/nexus_smoke_test.py

Makes one tiny call per model and prints OK / the error. Run this first; fix .env until all
five lines say OK, then run scripts/run_live_evidence.sh.
"""
import io
import os
import sys
import wave
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent / "backend"
os.chdir(BACKEND)
sys.path.insert(0, str(BACKEND))
os.environ.setdefault("DATABASE_URL", "sqlite:///./smoke_test.db")

from config import settings  # noqa: E402
from db.database import init_db  # noqa: E402
import nexus_client as nc  # noqa: E402

init_db()
if settings.NEXUS_OFFLINE_MOCK:
    sys.exit("NEXUS_OFFLINE_MOCK is true — set it to false in backend/.env to test the real API.")
if settings.NEXUS_API_KEY in ("", "not-set", "your_nexus_api_key_here"):
    sys.exit("Set NEXUS_API_KEY in backend/.env first.")

print(f"Base URL: {settings.NEXUS_BASE_URL}\n")
ok = True

r = nc.explain_anomalies_batch([{"anomaly_id": "SMOKE-1", "evidence": [
    {"source_id": "TXT-01", "type": "text", "text": "compressor kept running during the break"}]}], model="a")
print(f"LLM A  {settings.NEXUS_LLM_A:28} " + ("OK  tokens in/out %d/%d" % (r.input_tokens, r.output_tokens) if not r.error else "FAIL  " + r.error[:150]))
ok &= not r.error
r = nc.explain_anomalies_batch([{"anomaly_id": "SMOKE-2", "evidence": []}], model="b")
print(f"LLM B  {settings.NEXUS_LLM_B:28} " + ("OK  tokens in/out %d/%d" % (r.input_tokens, r.output_tokens) if not r.error else "FAIL  " + r.error[:150]))
ok &= not r.error

img = (Path(__file__).resolve().parent.parent / "evidence" / "samples" / "inspection_sheet_compressor_leak.jpg").read_bytes()
nc._CACHE_DIR.mkdir(exist_ok=True)
v = nc.extract_sheet_vision(img, task_hint="smoke_test")
print(f"Vision {settings.NEXUS_VISION_MODEL:28} " + ("OK  %d fields read" % len(v.fields) if not v.error else "FAIL  " + v.error[:150]))
ok &= not v.error

buf = io.BytesIO()
with wave.open(buf, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000); w.writeframes(b"\x00\x00" * 16000)
s = nc.transcribe_audio(buf.getvalue(), language="en")
print(f"STT    {settings.NEXUS_STT_MODEL:28} " + ("OK  (silence -> %r)" % s.transcript[:40] if not s.error else "FAIL  " + s.error[:150]))
ok &= not s.error

try:
    t = nc.synthesise_briefing("ResourceLens test.")
    print(f"TTS    {settings.NEXUS_TTS_MODEL:28} OK  {len(t.audio_bytes)} bytes")
except RuntimeError as e:
    print(f"TTS    {settings.NEXUS_TTS_MODEL:28} FAIL  {str(e)[:150]}")
    ok = False

from db.database import engine  # noqa: E402
engine.dispose()
try:
    Path("smoke_test.db").unlink(missing_ok=True)
except PermissionError:
    pass  # Windows may still hold the file briefly; it is harmless and git-ignored
print("\nAll models OK." if ok else "\nFix the failing lines in backend/.env (model names / base URL / key) and run again.")
sys.exit(0 if ok else 1)
