import Link from "next/link";

export default function HomePage() {
  return (
    <main className="page-shell">
      <div className="hero">
        <span className="eyebrow">Tech Sphere Challenge 2026</span>
        <h1 className="title">Post-Op Voice Agent</h1>
        <p className="subtitle">
          Frontend en Next.js + React para administrar el conocimiento vivo y operar la llamada clínica. Conecta con el backend Python para cargar documentos, recuperar evidencia y simular el triaje postoperatorio.
        </p>
        <nav className="nav">
          <Link href="/admin">Ir a administración</Link>
          <Link href="/call">Ir a llamada</Link>
        </nav>
      </div>

      <div className="grid">
        <section className="panel">
          <div className="panel-header">
            <span className="eyebrow">Arquitectura</span>
            <h2 className="section-title">Diseñado para el reto</h2>
            <p className="section-copy">
              Separación clara entre interfaz, lógica clínica y base vectorial. La consola administra documentos y la llamada consume el API.
            </p>
          </div>
          <div className="panel-body cards">
            <div className="card">
              <strong>Next.js</strong>
              <p className="muted">UI reactiva con App Router y componentes client-side donde hace falta interacción.</p>
            </div>
            <div className="card">
              <strong>Python backend</strong>
              <p className="muted">FastAPI expone ingestión, conversación y resumen estructurado.</p>
            </div>
            <div className="card">
              <strong>ChromaDB</strong>
              <p className="muted">Persistencia local del conocimiento clínico con actualización en caliente.</p>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <span className="eyebrow">Acceso rápido</span>
            <h2 className="section-title">Superficies disponibles</h2>
          </div>
          <div className="panel-body stack">
            <div className="metric">
              <span className="metric-label">Consola de administración</span>
              <div className="metric-value">Subir · listar · eliminar</div>
            </div>
            <div className="metric">
              <span className="metric-label">Interfaz de llamada</span>
              <div className="metric-value">Hablar · escuchar · resumir</div>
            </div>
            <div className="metric">
              <span className="metric-label">Trazabilidad</span>
              <div className="metric-value">Fuentes por respuesta</div>
            </div>
            <div className="button-row">
              <Link className="button button-primary" href="/admin">
                Abrir consola
              </Link>
              <Link className="button button-ghost" href="/call">
                Abrir llamada
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
