from __future__ import annotations

from dataclasses import dataclass, field
from uuid import uuid4

from app.models import ChatTurn
from app.services.chroma_store import ChromaKnowledgeBase
from app.services.triage import classify_severity, should_escalate
from app.services.llm import OllamaLLMClient
from app.core.config import Settings


@dataclass
class ConversationSession:
    session_id: str = field(default_factory=lambda: str(uuid4()))
    patient_id: str | None = None
    turns: list[ChatTurn] = field(default_factory=list)
    severity: str = "verde"
    escalation: bool = False
    sources: list[dict[str, str]] = field(default_factory=list)


class ConversationEngine:
    def __init__(self, kb: ChromaKnowledgeBase, settings: Settings) -> None:
        self.kb = kb
        self.sessions: dict[str, ConversationSession] = {}
        self.llm = OllamaLLMClient(settings)

    def get_session(self, session_id: str | None, patient_id: str | None = None) -> ConversationSession:
        if session_id and session_id in self.sessions:
            session = self.sessions[session_id]
            if patient_id:
                session.patient_id = patient_id
            return session
        session = ConversationSession(patient_id=patient_id)
        self.sessions[session.session_id] = session
        return session

    def reply(self, session_id: str | None, patient_id: str | None, message: str) -> ConversationSession:
        session = self.get_session(session_id, patient_id)
        session.turns.append(ChatTurn(role="user", content=message))
        severity = classify_severity(message)
        evidence = self.kb.search(message, top_k=4)
        session.sources = [hit.metadata | {"distance": str(hit.distance or 0)} for hit in evidence]
        session.severity = severity
        session.escalation = should_escalate(severity)
        # Use Ollama LLM instead of template
        answer = self.llm.generate_response(message, session.sources)
        session.turns.append(ChatTurn(role="assistant", content=answer))
        return session

    def summary(self, session_id: str) -> str:
        session = self.sessions[session_id]
        user_messages = [turn.content for turn in session.turns if turn.role == "user"]
        return (
            f"Paciente: {session.patient_id or 'desconocido'}\n"
            f"Turnos de paciente: {len(user_messages)}\n"
            f"Clasificación: {session.severity}\n"
            f"Escalamiento: {'sí' if session.escalation else 'no'}\n"
            f"Motivos: {' | '.join(user_messages[-3:]) if user_messages else 'sin conversación'}"
        )
