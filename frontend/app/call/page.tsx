import { CallPanel } from "@/components/call-panel";

export default function CallPage() {
  return (
    <main className="page-shell">
      <div className="hero">
        <span className="eyebrow">Llamada</span>
        <h1 className="title">Interfaz de conversación</h1>
        <p className="subtitle">
          Simula la llamada del paciente, observa la decisión clínica y genera un resumen estructurado de la sesión con trazabilidad.
        </p>
      </div>
      <div className="grid" style={{ gridTemplateColumns: "1fr" }}>
        <CallPanel />
      </div>
    </main>
  );
}
