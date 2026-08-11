from pathlib import Path

from app.core.config import get_settings
from app.services.chroma_store import create_knowledge_base
from app.services.ingest import ingest_directory


def main() -> None:
    settings = get_settings()
    kb = create_knowledge_base(settings)
    dataset_dir = Path(__file__).resolve().parents[2] / "dataset/textos"
    results = ingest_directory(kb, dataset_dir)
    print(f"Ingestados {len(results)} documentos desde {dataset_dir}")


if __name__ == "__main__":
    main()
