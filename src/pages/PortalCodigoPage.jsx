// src/pages/PortalCodigoPage.jsx
// 🔗 LINK CORTO DEL PORTAL (Franco 30/12/2026: «¿el link puede ser más corto?»)
//
//   El cliente entra por  https://bd-thames-frontend.vercel.app/p/K7M2QX9A
//   main.jsx lo pasa a  #/p/K7M2QX9A  (la app usa HashRouter) y esta pantalla pregunta al
//   backend de quién es el código (GET /public/portal/c/<código>/) y sigue al portal de siempre,
//   #/portal/<token>. Los links largos ya mandados siguen andando igual.

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const API_ORIGIN = String(
  import.meta.env.VITE_API_BASE ||
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" ? window.location.origin : "")
).trim().replace(/\/+$/g, "").replace(/\/api$/i, "");

export default function PortalCodigoPage() {
  const { codigo } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const r = await fetch(`${API_ORIGIN}/public/portal/c/${encodeURIComponent(codigo || "")}/`);
        if (r.status === 429) throw new Error("muchos");
        if (!r.ok) throw new Error("no");
        const d = await r.json();
        if (vivo && d?.token) navigate(`/portal/${d.token}`, { replace: true });
        else if (vivo) setError("no");
      } catch (e) {
        if (vivo) setError(e?.message === "muchos" ? "muchos" : "no");
      }
    })();
    return () => { vivo = false; };
  }, [codigo, navigate]);

  return (
    <div
      style={{
        minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center",
        background: "#F2F3F5", color: "#17171A", padding: 24, textAlign: "center",
        fontFamily: '"Source Sans 3", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif',
      }}
    >
      {error ? (
        <div style={{ maxWidth: 320, display: "flex", flexDirection: "column", gap: 8 }}>
          <b style={{ fontSize: 19 }}>
            {error === "muchos" ? "Esperá un minuto y probá de nuevo" : "Este link no es válido"}
          </b>
          <span style={{ fontSize: 15, color: "#5E5E66", lineHeight: 1.45 }}>
            {error === "muchos"
              ? "Entraste muchas veces seguidas."
              : "Puede que esté mal copiado. Pedile el link de nuevo a tu oficina por WhatsApp."}
          </span>
        </div>
      ) : (
        <span style={{ fontSize: 15, color: "#5E5E66" }}>Abriendo tu portal…</span>
      )}
    </div>
  );
}
