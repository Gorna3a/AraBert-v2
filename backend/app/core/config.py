"""Environment-backed configuration for the Transformers AraBERT backend."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv

BACKEND_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(dotenv_path=BACKEND_ROOT / ".env")


def _parse_cors_origins() -> List[str]:
    raw = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    origins = [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


@dataclass(frozen=True)
class Settings:
    """Application settings for local or Google Colab Transformers inference."""

    app_name: str = "AraBERT Playground API"
    app_version: str = "0.3.0"
    inference_provider: str = "transformers"
    device: str = field(default_factory=lambda: os.getenv("DEVICE", "auto").strip().lower() or "auto")
    preload_model: str = field(default_factory=lambda: os.getenv("PRELOAD_MODEL", "").strip())
    max_cached_models: int = field(
        default_factory=lambda: max(1, int(os.getenv("MAX_CACHED_MODELS", "3")))
    )
    max_input_chars: int = 4000
    max_question_chars: int = 500
    cors_origins: List[str] = field(default_factory=_parse_cors_origins)
    cors_origin_regex: Optional[str] = field(
        default_factory=lambda: os.getenv("CORS_ORIGIN_REGEX", r"https://.*\.vercel\.app").strip() or None
    )
    allow_all_origins: bool = field(
        default_factory=lambda: os.getenv("ALLOW_ALL_ORIGINS", "false").strip().lower() == "true"
    )


def get_settings() -> Settings:
    """Create a Settings snapshot from current environment variables."""
    return Settings()
