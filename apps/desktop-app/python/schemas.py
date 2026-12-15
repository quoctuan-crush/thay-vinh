from typing import Annotated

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


class Config(Payload):
    algorithms: list[str] = Field(default=["DSATUR", "WP"], min_length=1, max_length=9)
    seeds: list[Annotated[int, Field(ge=0, le=2147483647)]] = Field(
        default=[17, 31], min_length=1, max_length=240
    )
    limitMs: int = Field(default=20000, ge=100, le=60000)
    enableRl: bool = False
    maxRlSteps: int = Field(default=40, ge=1, le=100)
    weights: list[Weight] | None = Field(default=None, min_length=4, max_length=4)
    roomIds: list[Code] | None = None


class Batch(Payload):
    snapshot: Snapshot
    config: Config = Field(default_factory=Config)
