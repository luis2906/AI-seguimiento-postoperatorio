from __future__ import annotations

import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from app.core.config import Settings


class OllamaLLMClient:
    def __init__(self, settings: Settings) -> None:
        self.host = settings.ollama_host.rstrip("/")
        self.model = settings.ollama_model

    def generate_response(self, message: str, context: list[dict] | None = None) -> str:
        context_lines = []
        if context:
            for doc in context[:3]:
                context_lines.append(f"- {doc.get('filename', 'fuente desconocida')}")

        system_prompt = (
            "Eres un asistente clínico de triaje post-operatorio. "
            "Respondes en español, con empatía, claridad y brevedad. "
            "Si detectas signos de alarma, indicas escalamiento inmediato."
        )

        payload = {
            "model": self.model,
            "prompt": (
                f"{system_prompt}\n\n"
                f"Paciente: {message}\n\n"
                f"Evidencia:\n{chr(10).join(context_lines) if context_lines else '- sin evidencia recuperada'}\n\n"
                "Redacta una respuesta breve, natural y útil para una llamada clínica."
            ),
            "stream": False,
        }

        request = Request(
            f"{self.host}/api/generate",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        try:
            with urlopen(request, timeout=120) as response:
                data = json.loads(response.read().decode("utf-8"))
            return data.get("response", "No se pudo generar respuesta").strip()
        except (HTTPError, URLError, TimeoutError) as exc:
            return f"No pude contactar a Ollama para generar la respuesta: {exc}"
