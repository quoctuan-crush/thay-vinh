from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Code = Annotated[str, StringConstraints(min_length=1, max_length=64)]
Positive = Annotated[int, Field(ge=1)]
Weight = Annotated[float, Field(ge=0, le=1_000_000, allow_inf_nan=False)]


class Payload(BaseModel):
    model_config = ConfigDict(strict=True)


class Course(Payload):
    courseId: Code
    name: str
    allowedSlotIds: list[Code] | None = None
    fixedSlotId: Code | None = None
    requireLab: bool = False
    enrolled: Positive | None = None
    lecturer: str | None = Field(default=None, min_length=1, max_length=160)
    conflictIds: list[Code] | None = Field(default=None, max_length=9999)
    durationMinutes: int | None = Field(default=None, ge=1, le=600)


class Enrollment(Payload):
    studentId: Code
    courseId: Code


class Slot(Payload):
    slotId: Code
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    invigilators: int = Field(ge=0)
    maxRooms: int = Field(ge=0)


class Room(Payload):
    roomId: Code
    building: str
    capacity: Positive
    availableSlotIds: list[Code]
    lab: bool = False


class Snapshot(Payload):
    semesterId: Code
    catalogVersion: int = Field(ge=0)
    courses: list[Course]
    enrollments: list[Enrollment]
    slots: list[Slot]
    rooms: list[Room]
    weights: list[Weight] = Field(default=[3, 1, 5, 2], min_length=4, max_length=4)
    invigilatorsPerRoom: Positive = 2


class ValidateRequest(Payload):
    snapshot: Snapshot


class SolveRequest(ValidateRequest):
    runId: Code
    algorithm: Literal["WP", "DSATUR", "FF", "BF", "EXACT", "TABU", "SA", "GA", "ACO"]
    seed: int = Field(ge=0, le=2_147_483_647)
    limitMs: int = Field(ge=1, le=60_000)
    enableRl: bool = False
    maxRlSteps: int = Field(default=40, ge=1, le=100)
    modelVersion: str | None = None
    modelHash: str | None = None
