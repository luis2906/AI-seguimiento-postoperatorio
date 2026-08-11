import { AdminPanel } from "@/components/admin-panel";

export default function AdminPage() {
  return (
    <main className="page-shell">
      <div className="hero">
        <span className="eyebrow">Administración</span>
        <h1 className="title">Conocimiento vivo</h1>
        <p className="subtitle">
          Carga documentos clínicos, verifica que estén disponibles y elimínalos cuando deban desaparecer del contexto del agente.
        </p>
      </div>
      <div className="grid" style={{ gridTemplateColumns: "1fr" }}>
        <AdminPanel />
      </div>
    </main>
  );
}
