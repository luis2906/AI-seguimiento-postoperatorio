from __future__ import annotations

from pathlib import Path

from pypdf import PdfReader

try:
    import pymupdf as fitz  # type: ignore
except ModuleNotFoundError:  # pragma: no cover
    fitz = None

from app.services.chroma_store import ChromaKnowledgeBase


def extract_text(path: Path) -> str:
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        if fitz is not None:
            doc = fitz.open(path)
            return "\n".join(page.get_text("text") for page in doc)
        reader = PdfReader(str(path))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    return path.read_text(encoding="utf-8", errors="ignore")


def ingest_file(kb: ChromaKnowledgeBase, path: Path) -> dict[str, str | int]:
    text = extract_text(path)
    record = kb.upsert_document(filename=path.name, text=text, source=str(path))
    return {
        "document_id": record.document_id,
        "filename": record.filename,
        "chunk_count": record.chunk_count,
    }


def ingest_directory(kb: ChromaKnowledgeBase, directory: Path) -> list[dict[str, str | int]]:
    results: list[dict[str, str | int]] = []
    for path in sorted(directory.rglob("*")):
        if path.is_file() and path.suffix.lower() in {".pdf", ".txt"}:
            results.append(ingest_file(kb, path))
    return results
