from functools import lru_cache

from fastapi import APIRouter, Depends, File, UploadFile

from app.core.config import Settings, get_settings
from app.models import DocumentInfo
from app.services.chroma_store import ChromaKnowledgeBase, create_knowledge_base
from app.services.ingest import ingest_file

router = APIRouter(prefix="/admin", tags=["admin"])


@lru_cache(maxsize=1)
def get_kb() -> ChromaKnowledgeBase:
    return create_knowledge_base(get_settings())


@router.get("/documents", response_model=list[DocumentInfo])
def list_documents(kb: ChromaKnowledgeBase = Depends(get_kb)) -> list[DocumentInfo]:
    return kb.list_documents()


@router.post("/documents", response_model=DocumentInfo)
async def upload_document(
    file: UploadFile = File(...),
    kb: ChromaKnowledgeBase = Depends(get_kb),
    settings: Settings = Depends(get_settings),
) -> DocumentInfo:
    destination = settings.uploads_dir / file.filename
    destination.write_bytes(await file.read())
    result = ingest_file(kb, destination)
    return DocumentInfo(
        document_id=str(result["document_id"]),
        filename=str(result["filename"]),
        chunk_count=int(result["chunk_count"]),
        status="available",
        source=str(destination),
    )


@router.delete("/documents/{document_id}")
def delete_document(document_id: str, kb: ChromaKnowledgeBase = Depends(get_kb)) -> dict[str, bool]:
    return {"deleted": kb.delete_document(document_id)}
