import os
from functools import lru_cache
from pathlib import Path

from pydantic import BaseModel


class Settings(BaseModel):
    app_name: str = "Post-Op Voice Agent"
    app_version: str = "0.1.0"
    data_dir: Path = Path(__file__).resolve().parents[3] / "data"
    chroma_dir: Path = Path(__file__).resolve().parents[3] / "data/chroma"
    uploads_dir: Path = Path(__file__).resolve().parents[3] / "data/uploads"
    chunk_size: int = 1200
    chunk_overlap: int = 200
    embedding_model: str = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
    ollama_host: str = os.getenv("OLLAMA_HOST", "http://localhost:11434")
    ollama_model: str = os.getenv("OLLAMA_MODEL", "mistral")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    settings = Settings()
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    settings.chroma_dir.mkdir(parents=True, exist_ok=True)
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    return settings
