"""HTTP request bodies. Domain validation runs in intake and the solver."""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class RequestBody(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class ParseRequest(RequestBody):
    csv: str | None = None
    slotCsv: str | None = None
    roomCsv: str | None = None
    dimacs: str | None = None
    slots: list[dict] = Field(default_factory=list)


class ValidateRequest(RequestBody):
    rows: list[dict]
    slots: list[dict]


class SolveRequest(RequestBody):
    catalog: dict
    config: dict = Field(default_factory=dict)


class RetrySaveRequest(RequestBody):
    action: Literal["save"]
    id: str = Field(min_length=1)
    catalog: dict
    config: dict
    runs: list[dict] = Field(max_length=240)
    status: Literal["COMPLETED", "FAILED", "CANCELLED"]


class ExportRequest(RequestBody):
    catalog: dict
    run: dict
    byRoom: bool = False
