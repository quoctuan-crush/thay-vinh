"""Configuration shared by the scheduling engine and offline experiments."""
from pathlib import Path

from pydantic import BaseModel, Field
import yaml

ROOT = Path(__file__).resolve().parents[1]


class Settings(BaseModel):
    solver_threads: int = Field(ge=1, le=8, strict=True)


SETTINGS = Settings.model_validate(yaml.safe_load((ROOT / "config.yaml").read_text(encoding="utf-8")))
