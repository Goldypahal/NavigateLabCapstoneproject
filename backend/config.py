"""
config.py — Application settings loaded from environment variables.
"""

from functools import lru_cache
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Nexus API
    NEXUS_API_KEY: str = "not-set"
    NEXUS_BASE_URL: str = "https://nexusapi.navigatelabs.ai/v1"
    NEXUS_VISION_MODEL: str = "gpt-6-luna"
    NEXUS_STT_MODEL: str = "whisper-1"
    NEXUS_LLM_A: str = "gpt-6-luna"
    NEXUS_LLM_B: str = "claude-haiku-5-5"
    NEXUS_TTS_MODEL: str = "polly-standard"
    NEXUS_TTS_VOICE: str = "Aditi"

    @field_validator(
        "NEXUS_API_KEY",
        "NEXUS_BASE_URL",
        "NEXUS_VISION_MODEL",
        "NEXUS_STT_MODEL",
        "NEXUS_LLM_A",
        "NEXUS_LLM_B",
        "NEXUS_TTS_MODEL",
        "NEXUS_TTS_VOICE",
        mode="before",
    )
    @classmethod
    def _strip_whitespace(cls, v):
        return v.strip() if isinstance(v, str) else v
    # true = no network calls; AI steps return clearly labelled "offline-mock" output (tests/demo only)
    NEXUS_OFFLINE_MOCK: bool = False
    # 'batched' (optimised, default) or 'baseline_v1' (original strategy, for the token comparison only)
    EXPLAIN_STRATEGY: str = "batched"

    # Database
    DATABASE_URL: str = "sqlite:///./resourcelens.db"

    # App
    APP_ENV: str = "development"
    APP_SECRET_KEY: str = "change-me"
    SQL_ECHO: bool = False

    # Anomaly detection thresholds (code — not AI)
    ANOMALY_THRESHOLD_PCT: float = 20.0   # % above baseline
    ANOMALY_SIGMA: float = 2.0            # standard deviations
    BASELINE_WEEKS: int = 4               # look-back window

    # Water balance threshold (kL/day before flagging)
    WATER_UNACCOUNTED_THRESHOLD_KL: float = 5.0

    # Cost (stretch)
    ENERGY_TARIFF_PER_KWH: float = 7.5   # ₹
    WATER_TARIFF_PER_KL: float = 45.0    # ₹
    TOD_PEAK_TARIFF: float = 9.0          # ₹/kWh peak
    TOD_PEAK_HOURS: str = "09:00-23:00"

    # CORS
    FRONTEND_URL: str = "http://localhost:5173"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

