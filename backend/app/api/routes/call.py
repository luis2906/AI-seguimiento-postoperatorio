from functools import lru_cache

from fastapi import APIRouter, Depends

from app.core.config import get_settings, Settings
from app.models import CallRequest, CallResponse, SummaryResponse
from app.services.chroma_store import create_knowledge_base
from app.services.conversation import ConversationEngine

router = APIRouter(prefix="/call", tags=["call"])


@lru_cache(maxsize=1)
def get_engine(settings: Settings = Depends(get_settings)) -> ConversationEngine:
    kb = create_knowledge_base(settings)
    return ConversationEngine(kb, settings)


@router.post("/turn", response_model=CallResponse)
def turn(request: CallRequest, engine: ConversationEngine = Depends(get_engine)) -> CallResponse:
    session = engine.reply(request.session_id, request.patient_id, request.message)
    answer = session.turns[-1].content if session.turns else ""
    return CallResponse(
        session_id=session.session_id,
        answer=answer,
        severity=session.severity,  # type: ignore[arg-type]
        escalation=session.escalation,
        sources=session.sources,
    )


@router.get("/summary/{session_id}", response_model=SummaryResponse)
def summary(session_id: str, engine: ConversationEngine = Depends(get_engine)) -> SummaryResponse:
    session = engine.sessions.get(session_id)
    if session is None:
        return SummaryResponse(
            session_id=session_id,
            summary="Sesión no encontrada",
            severity="verde",
            escalation=False,
            sources=[],
        )
    return SummaryResponse(
        session_id=session.session_id,
        patient_id=session.patient_id,
        summary=engine.summary(session.session_id),
        severity=session.severity,  # type: ignore[arg-type]
        escalation=session.escalation,
        sources=session.sources,
    )
