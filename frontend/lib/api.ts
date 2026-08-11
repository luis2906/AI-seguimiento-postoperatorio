export type DocumentInfo = {
  document_id: string;
  filename: string;
  status: string;
  chunk_count: number;
  source?: string | null;
  created_at?: string;
};

export type CallResponse = {
  session_id: string;
  answer: string;
  severity: "verde" | "amarillo" | "rojo";
  escalation: boolean;
  sources: Array<Record<string, string>>;
};

export type SummaryResponse = {
  session_id: string;
  patient_id?: string | null;
  summary: string;
  severity: "verde" | "amarillo" | "rojo";
  escalation: boolean;
  sources: Array<Record<string, string>>;
};

const baseUrl = "/api";

export async function fetchDocuments(): Promise<DocumentInfo[]> {
  const response = await fetch(`${baseUrl}/admin/documents`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("No se pudieron cargar los documentos");
  }
  return response.json();
}

export async function uploadDocument(file: File): Promise<DocumentInfo> {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`${baseUrl}/admin/documents`, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) {
    throw new Error("No se pudo subir el documento");
  }
  return response.json();
}

export async function deleteDocument(documentId: string): Promise<void> {
  const response = await fetch(`${baseUrl}/admin/documents/${documentId}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    throw new Error("No se pudo eliminar el documento");
  }
}

export async function sendTurn(payload: {
  session_id?: string | null;
  patient_id?: string | null;
  message: string;
}): Promise<CallResponse> {
  const response = await fetch(`${baseUrl}/call/turn`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error("No se pudo enviar el turno");
  }
  return response.json();
}

export async function fetchSummary(sessionId: string): Promise<SummaryResponse> {
  const response = await fetch(`${baseUrl}/call/summary/${sessionId}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("No se pudo obtener el resumen");
  }
  return response.json();
}


