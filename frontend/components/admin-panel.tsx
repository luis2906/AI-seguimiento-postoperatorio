"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";

import { deleteDocument, fetchDocuments, uploadDocument, type DocumentInfo } from "@/lib/api";

export function AdminPanel() {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [message, setMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const loadDocuments = async () => {
    setIsLoading(true);
    try {
      const data = await fetchDocuments();
      setDocuments(data);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error desconocido");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadDocuments();
  }, []);

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setMessage("");
    try {
      await uploadDocument(file);
      setMessage(`Documento procesado y disponible: ${file.name}`);
      loadDocuments();
      event.target.value = "";
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error desconocido");
    }
  };

  const handleDelete = async (documentId: string) => {
    setMessage("");
    try {
      await deleteDocument(documentId);
      setMessage("Documento eliminado");
      loadDocuments();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error desconocido");
    }
  };

  return (
    <section className="panel">
      <div className="panel-header">
        <span className="eyebrow">Conocimiento vivo</span>
        <h2 className="section-title">Administración del corpus clínico</h2>
        <p className="section-copy">
          Sube PDFs o TXT, verifica que queden procesados y elimínalos cuando quieras que el agente los olvide.
        </p>
      </div>
      <div className="panel-body stack">
        <label className="card">
          <strong>Subir documento</strong>
          <p className="muted">El archivo se ingiere en ChromaDB y queda disponible para recuperación.</p>
          <input className="input" type="file" accept=".pdf,.txt" onChange={handleUpload} />
        </label>

        <div className="button-row">
          <button className="button button-ghost" onClick={() => void loadDocuments()} disabled={isLoading} type="button">
            {isLoading ? "Actualizando..." : "Refrescar lista"}
          </button>
        </div>

        {message ? <div className="badge">{message}</div> : null}

        <div className="list">
          {documents.length === 0 ? <div className="card muted">Todavía no hay documentos cargados.</div> : null}
          {documents.map((document) => (
            <div className="doc-row" key={document.document_id}>
              <div>
                <strong>{document.filename}</strong>
                <div className="muted mono">{document.document_id}</div>
              </div>
              <span className="badge badge-green">{document.status}</span>
              <span className="badge">{document.chunk_count} chunks</span>
              <button className="button button-ghost" onClick={() => handleDelete(document.document_id)} type="button">
                Eliminar
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
