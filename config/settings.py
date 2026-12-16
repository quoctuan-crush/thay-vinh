"""Read defaults once. Environment variables override desktop settings at launch."""
import os
from pathlib import Path

from dotenv import load_dotenv
from pydantic import BaseModel, ConfigDict, Field
import yaml

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "src" / "frontend"


class Settings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid", strict=True)

    port: int = Field(ge=1, le=65535)
    mongo_port: int = Field(ge=1, le=65535)
    solver_threads: int = Field(ge=1, le=8)
    idle_seconds: int = Field(ge=10)
    close_delay_seconds: float = Field(gt=0)


SETTINGS = Settings.model_validate(yaml.safe_load((ROOT / "config.yaml").read_text(encoding="utf-8")))


def load_environment():
    load_dotenv(ROOT / ".env", override=False, encoding="utf-8-sig")


def runtime_dir() -> Path:
    return (ROOT / (os.getenv("EXAM_DATA") or ".runtime")).resolve()
