from __future__ import annotations

import json
import hashlib
import re
from dataclasses import dataclass
from datetime import datetime, timezone
from uuid import uuid4

import chromadb

from app.core.config import Settings, get_settings
from app.models import DocumentInfo


@dataclass
class SearchHit:
    text: str
    metadata: dict[str, str]
    distance: float | None = None


class HashEmbeddingFunction:
    def __init__(self, dimensions: int = 128) -> None:
        self.dimensions = dimensions

    def __call__(self, input: list[str]) -> list[list[float]]:  # noqa: A002
        return [self._embed(text) for text in input]

    def _embed(self, text: str) -> list[float]:
        values = [0.0] * self.dimensions
        tokens = re.findall(r"\w+", text.lower())
        if not tokens:
            return values
        for token in tokens:
            digest = hashlib.blake2b(token.encode("utf-8"), digest_size=16).digest()
            for index in range(self.dimensions):
                byte = digest[index % len(digest)]
                values[index] += (byte / 255.0) - 0.5
        norm = sum(value * value for value in values) ** 0.5 or 1.0
        return [value / norm for value in values]


class ChromaKnowledgeBase:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.client = chromadb.PersistentClient(path=str(settings.chroma_dir))
        self.embedding_function = HashEmbeddingFunction()
        self.collection = self.client.get_or_create_collection(
            name="clinical_knowledge",
            embedding_function=self.embedding_function,
            metadata={"hnsw:space": "cosine"},
        )
        self.manifest_path = settings.chroma_dir / "manifest.json"

    def _load_manifest(self) -> dict[str, dict[str, object]]:
        if not self.manifest_path.exists():
            return {}
        return json.loads(self.manifest_path.read_text(encoding="utf-8"))

    def _save_manifest(self, manifest: dict[str, dict[str, object]]) -> None:
        self.manifest_path.write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
        )

    def chunk_text(self, text: str) -> list[str]:
        clean = " ".join(text.split())
        if not clean:
            return []
        chunks: list[str] = []
        start = 0
        size = self.settings.chunk_size
        overlap = self.settings.chunk_overlap
        while start < len(clean):
            end = min(len(clean), start + size)
            chunks.append(clean[start:end])
            if end >= len(clean):
                break
            start = max(0, end - overlap)
        return chunks

    def upsert_document(self, filename: str, text: str, source: str | None = None) -> DocumentInfo:
        document_id = str(uuid4())
        chunks = self.chunk_text(text)
        ids = [f"{document_id}:{index}" for index in range(len(chunks))]
        metadata = [
            {
                "document_id": document_id,
                "filename": filename,
                "source": source or filename,
                "chunk_index": str(index),
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
            for index in range(len(chunks))
        ]
        if chunks:
            self.collection.add(ids=ids, documents=chunks, metadatas=metadata)
        manifest = self._load_manifest()
        manifest[document_id] = {
            "document_id": document_id,
            "filename": filename,
            "source": source or filename,
            "chunk_count": len(chunks),
            "status": "available",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self._save_manifest(manifest)
        return DocumentInfo(
            document_id=document_id,
            filename=filename,
            status="available",
            chunk_count=len(chunks),
            source=source,
        )

    def list_documents(self) -> list[DocumentInfo]:
        manifest = self._load_manifest()
        return [DocumentInfo(**item) for item in manifest.values()]

    def delete_document(self, document_id: str) -> bool:
        manifest = self._load_manifest()
        record = manifest.pop(document_id, None)
        if record is None:
            return False
        self.collection.delete(where={"document_id": document_id})
        self._save_manifest(manifest)
        return True

    def search(self, query: str, top_k: int = 4) -> list[SearchHit]:
        result = self.collection.query(query_texts=[query], n_results=top_k)
        documents = result.get("documents", [[]])[0]
        metadatas = result.get("metadatas", [[]])[0]
        distances = result.get("distances", [[]])[0]
        hits: list[SearchHit] = []
        for text, metadata, distance in zip(documents, metadatas, distances, strict=False):
            hits.append(SearchHit(text=text, metadata=metadata or {}, distance=distance))
        return hits


def create_knowledge_base(settings: Settings | None = None) -> ChromaKnowledgeBase:
    return ChromaKnowledgeBase(settings or get_settings())
