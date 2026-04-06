from pydantic import BaseModel
from typing import Optional


# --- Areas ---

class AreaCreate(BaseModel):
    name: str


class Area(BaseModel):
    id: int
    name: str


# --- Projects ---

class ProjectCreate(BaseModel):
    name: str
    area_id: int


class Project(BaseModel):
    id: int
    name: str
    area_id: int


# --- Time Entries ---

class TimeEntryStart(BaseModel):
    project_id: int
    note: Optional[str] = None


class TimeEntryStop(BaseModel):
    stopped_at: str


class TimeEntry(BaseModel):
    id: int
    project_id: int
    started_at: str
    stopped_at: Optional[str] = None
    note: Optional[str] = None