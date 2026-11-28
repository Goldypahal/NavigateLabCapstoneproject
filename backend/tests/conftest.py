"""
Test configuration: use a throw-away SQLite database and never call the real Nexus API.
Must run before config/db modules are imported, which pytest guarantees for conftest.py.
"""
import os
import tempfile

_tmp = tempfile.mkdtemp(prefix="resourcelens_test_")
os.environ.setdefault("DATABASE_URL", f"sqlite:///{_tmp}/test.db")
os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault("NEXUS_OFFLINE_MOCK", "true")
