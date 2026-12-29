from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class WorkoutSetBase(BaseModel):
    exercise_id: UUID
    set_number: int = Field(..., ge=1)
    reps: int | None = Field(None, ge=0)
    weight_kg: float | None = Field(None, ge=0, allow_inf_nan=False)
    body_load_kg: float | None = Field(None, gt=0, le=500)
    assistance_kg: float | None = Field(None, ge=0, le=500)

    @model_validator(mode="after")
    def check_support(self):
        if self.assistance_kg is not None and (
            not self.body_load_kg or self.assistance_kg >= self.body_load_kg
        ):
            raise ValueError("Assistance requires a larger supported body load")
        return self

    rpe: float | None = Field(None, ge=1, le=10)
    notes: str | None = Field(None, max_length=255)


class WorkoutSetCreate(WorkoutSetBase):
    pass


class WorkoutSetRead(WorkoutSetBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID


class WorkoutBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=150)
    notes: str | None = None
    performed_at: date
    duration_minutes: int | None = Field(
        None, ge=0, le=600
    )  # aligns with MAX_WORKOUT_DURATION_MINUTES


class WorkoutCreate(WorkoutBase):
    sets: list[WorkoutSetCreate] = Field(
        default_factory=list, description="Optional; empty list allowed for planned workouts"
    )

    @model_validator(mode="after")
    def unique_set_numbers(self) -> "WorkoutCreate":
        numbers = [s.set_number for s in self.sets]
        if len(numbers) != len(set(numbers)):
            raise ValueError("set_number must be unique within a workout")
        return self


class WorkoutUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=150)
    notes: str | None = None
    performed_at: date | None = None
    duration_minutes: int | None = Field(
        None, ge=0, le=600
    )  # aligns with MAX_WORKOUT_DURATION_MINUTES


class WorkoutRead(WorkoutBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    created_at: datetime
    sets: list[WorkoutSetRead] = []
    total_volume_kg: float | None = None


# duration_minutes capped at 600 (10 hours)
