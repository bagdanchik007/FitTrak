from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.domain.exercise.academy import COACHING, LESSONS
from app.domain.exercise.guides import GUIDES
from app.domain.exercise.involvement import GROUPS, Involvement, involvement
from app.domain.exercise.technique import TECHNIQUE


class TargetMap(BaseModel):
    model_config = ConfigDict(extra="forbid")
    primary: list[str] = Field(min_length=1, max_length=3)
    secondary: list[str] = Field(default_factory=list, max_length=6)

    @model_validator(mode="after")
    def validate_map(self):
        groups = self.primary + self.secondary
        if len(set(groups)) != len(groups) or not set(groups).issubset(GROUPS):
            raise ValueError("Unknown or duplicate muscle")
        return self


class ExerciseBase(BaseModel):
    target_map: TargetMap | None = None
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str = Field(..., min_length=1, max_length=120)
    description: str | None = None
    muscle_group: str | None = Field(None, max_length=80)
    equipment: str | None = Field(None, max_length=80)


class ExerciseCreate(ExerciseBase):
    pass


class ExerciseUpdate(BaseModel):
    target_map: TargetMap | None = None
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str | None = Field(None, min_length=1, max_length=120)
    description: str | None = None
    muscle_group: str | None = Field(None, max_length=80)
    equipment: str | None = Field(None, max_length=80)


class TechniqueCheck(BaseModel):
    issue: str
    correction: str


class ExerciseGuide(BaseModel):
    checks: list[TechniqueCheck] = Field(default_factory=list)
    reference: str | None = None
    steps: list[str]
    mistake: str
    correction: str
    level: str
    safety: str = "Bei Schmerzen abbrechen. Neue Bewegungen zuerst mit geringer Belastung unter Anleitung üben."

    secondary: str
    image: str | None = None
    source: str | None = None
    author: str | None = None
    license: str | None = None


class ExerciseRead(ExerciseBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_by: UUID | None = None
    created_at: datetime

    guide_key: str | None = Field(default=None, exclude=True)
    muscles: Involvement | None = None
    guide: ExerciseGuide | None = None

    @model_validator(mode="after")
    def attach_guide(self):
        self.muscles = involvement(
            self.guide_key,
            self.muscle_group,
            self.target_map.model_dump() if self.target_map else None,
        )
        info = GUIDES.get(self.guide_key)
        if info:
            extras = COACHING.get(self.guide_key, {})
            if self.guide_key in LESSONS:
                extras = {
                    "reference": f"https://www.strengthlog.com/{LESSONS[self.guide_key].source}/"
                }
            self.guide = ExerciseGuide(**info, **TECHNIQUE[self.guide_key], **extras)
            self.description = self.description or info["description"]
        return self
