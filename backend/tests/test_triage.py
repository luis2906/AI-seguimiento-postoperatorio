from app.services.triage import classify_severity, should_escalate


def test_red_flag_detection() -> None:
    assert classify_severity("Tengo fiebre de 39 y me falta el aire") == "rojo"
    assert should_escalate("rojo") is True


def test_green_default() -> None:
    assert classify_severity("Solo tengo un poco de dolor leve") == "verde"
