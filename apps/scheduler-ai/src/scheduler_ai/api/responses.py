from typing import Literal
from pydantic import BaseModel, ConfigDict


class Extensible(BaseModel):
    model_config = ConfigDict(extra="allow")


class ValidationErrorResponse(BaseModel):
    code: Literal["VALIDATION_ERROR"]
    details: list[dict]


class ModelStatus(Extensible):
    ready: bool
    version: str | None
    reason: str
    sha256: str | None = None


class HealthResponse(BaseModel):
    ok: bool
    model: ModelStatus
    algorithms: list[str]


class Violation(Extensible):
    code: str
    message: str
    courseIds: list[str] | None = None
    slotId: str | None = None
    sharedStudents: int | None = None


class Capacity(BaseModel):
    slotId: str
    maxRooms: int
    maxSeats: int


class ValidationResult(BaseModel):
    valid: bool
    violations: list[Violation]
    lowerBound: int | None = None
    coursesCount: int | None = None
    edges: int | None = None
    capacity: list[Capacity] | None = None


class Allocation(BaseModel):
    roomId: str
    building: str
    allocated: int
    capacity: int


class ScheduleRow(BaseModel):
    courseId: str
    date: str
    slotId: str
    enrolled: int
    rooms: list[Allocation]


class Components(BaseModel):
    adjacent: int
    sameDay: int
    extraRooms: int
    extraBuildings: int


class Outcome(BaseModel):
    runId: str
    algorithm: str
    seed: int
    status: Literal["SUCCEEDED", "TIMEOUT", "FAILED", "SKIPPED"]
    reason: str
    elapsedMs: int
    details: Violation | None = None
    schedule: list[ScheduleRow] | None = None
    baselineSchedule: list[ScheduleRow] | None = None
    baselinePenalty: float | None = None
    finalPenalty: float | None = None
    optimization: Literal["BASELINE_KEPT", "RL_APPLIED"] | None = None
    slotsUsed: int | None = None
    penaltyComponents: Components | None = None
    modelVersion: str | None = None
    rlSteps: int | None = None
    rlTrace: list[dict] | None = None
