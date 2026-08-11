from __future__ import annotations

import re

RED_FLAGS = [
    r"fiebre.*(39|40)",
    r"pus|secreci[oó]n purulenta",
    r"dolor.*(8|9|10)",
    r"sangrado abundante",
    r"dificultad para respirar|falta de aire",
    r"pecho|dolor tor[aá]cico",
    r"confusi[oó]n|desmayo",
    r"no puedo orinar|no he orinado",
]

YELLOW_FLAGS = [
    r"fiebre.*(37\.[6-9]|38)",
    r"dolor.*(4|5|6|7)",
    r"enrojecimiento",
    r"hinchaz[oó]n",
    r"n[aá]usea|v[oó]mito",
    r"camino con dificultad|me cuesta moverme",
]


def classify_severity(text: str) -> str:
    normalized = text.lower()
    if any(re.search(pattern, normalized) for pattern in RED_FLAGS):
        return "rojo"
    if any(re.search(pattern, normalized) for pattern in YELLOW_FLAGS):
        return "amarillo"
    return "verde"


def should_escalate(severity: str) -> bool:
    return severity in {"amarillo", "rojo"}


def build_clinical_answer(query: str, evidence: list[dict[str, str]], severity: str) -> str:
    if severity == "rojo":
        lead = "Esto suena a un signo de alarma y necesito escalarlo a personal capacitado."
    elif severity == "amarillo":
        lead = "Veo señales que ameritan vigilancia cercana y posible revisión clínica."
    else:
        lead = "Por ahora suena compatible con una evolución esperable, pero voy a confirmar algunos puntos."

    evidence_lines = []
    for item in evidence[:3]:
        source = item.get("filename", "fuente")
        evidence_lines.append(f"- {source}")

    evidence_block = "\n".join(evidence_lines) if evidence_lines else "- Sin evidencia recuperada"
    return (
        f"{lead}\n"
        f"Con lo que me cuentas: {query.strip()}\n"
        f"Fuentes revisadas:\n{evidence_block}\n"
        "Si notas empeoramiento, sangrado, fiebre alta o dificultad para respirar, busca atención inmediata."
    )
