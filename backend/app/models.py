from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


Severity = Literal["verde", "amarillo", "rojo"]


class DocumentInfo(BaseModel):
    document_id: str
    filename: str
    status: str = "available"
    chunk_count: int = 0
    source: str | None = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class CallRequest(BaseModel):
    session_id: str | None = None
    patient_id: str | None = None
    message: str


class CallResponse(BaseModel):
    session_id: str
    answer: str
    severity: Severity
    escalation: bool
    sources: list[dict[str, str]] = []


class SummaryResponse(BaseModel):
    session_id: str
    patient_id: str | None = None
    summary: str
    severity: Severity
    escalation: bool
    sources: list[dict[str, str]] = []
