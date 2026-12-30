// src/components/portal/TraeUnAmigo.jsx
// 🤝 Club Thames · «Invitá a un amigo» (30/12/2026: pasó de «Mi perfil» al INICIO del portal).
//
//   · Tu amigo dice tu código en la oficina → arranca con $2.000 menos en su primera cuota.
//   · Cuando tu amigo paga esa cuota → vos ganás $5.000, descontados SOLOS de tu próxima cuota.
//   · Si traés varios, va uno por cuota.
//   Los números vienen del backend (clientes/club.py): club.premio_amigo y club.premio_invitado.
//
// También exporta <BienvenidaAmigo>: el cartel para el amigo («Te recomendó Juan P.»).

import { useState } from "react";
import toast from "react-hot-toast";
import Icono3D from "./Icono3D";

const money = (n) => `$${Number(n || 0).toLocaleString("es-AR")}`;
const fecha = (iso) => (iso ? iso.split("-").reverse().slice(0, 2).join("/") : "");

const caja = {
  background: "var(--card)", borderRadius: 18, padding: 16,
  boxShadow: "var(--lista-sombra)", border: "var(--lista-borde)",
};

const ESTADOS = {
  esperando: { texto: "Falta que pague su primera cuota", chip: "Esperando", verde: false },
  ganado: { texto: "Ganaste el premio: se descuenta en tu próxima cuota", chip: "Ganado", verde: true },
  asignado: { texto: null, chip: "Ganado", verde: true },
  usado: { texto: "Ya lo usaste", chip: "Usado", verde: false },
};

export default function TraeUnAmigo({ club, nombreCliente }) {
  const [copiado, setCopiado] = useState(false);
  if (!club?.activo || !club.codigo_invitacion) return null;

  const nombre = (nombreCliente || "").split(" ")[0];
  const mensaje =
    `¡Hola! Yo tengo el seguro del auto con Thames Seguros y estoy muy bien atendido. ` +
    `Si te asegurás con ellos, decí mi código *${club.codigo_invitacion}* y arrancás con ` +
    `${money(club.premio_invitado)} de descuento.${nombre ? ` — ${nombre}` : ""}`;
  const amigos = club.amigos || [];

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(club.codigo_invitacion);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      toast("Tu código: " + club.codigo_invitacion);
    }
  };

  return (
    <div style={{ margin: "16px 16px 0", display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ ...caja, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <span
            aria-hidden="true"
            style={{
              width: 44, height: 44, borderRadius: 14, flexShrink: 0, display: "flex",
              alignItems: "center", justifyContent: "center",
              background: "color-mix(in srgb, var(--m) 10%, transparent)",
            }}
          >
            <Icono3D nombre="amigo" size={30} />
          </span>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <span style={{ fontSize: 17, fontWeight: 800 }}>Invitá a un amigo y ganá {money(club.premio_amigo)}</span>
            <span style={{ fontSize: 14, color: "var(--t2)", lineHeight: 1.4 }}>
              Tu amigo arranca con {money(club.premio_invitado)} menos en su primera cuota. Cuando la paga,
              te descontamos {money(club.premio_amigo)} de la tuya.
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", borderRadius: 12, background: "var(--bg)", border: "1px dashed var(--div)" }}>
          <span style={{ flex: 1, fontSize: 16, fontWeight: 800, letterSpacing: ".05em" }}>{club.codigo_invitacion}</span>
          <button
            type="button"
            onClick={copiar}
            style={{ minHeight: 38, padding: "0 12px", borderRadius: 10, border: "none", background: "var(--card)", color: "var(--m)", fontFamily: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
          >
            {copiado ? "¡Copiado!" : "Copiar"}
          </button>
        </div>

        <a
          href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
          target="_blank"
          rel="noreferrer"
          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, height: 50, borderRadius: 14, background: "#15704F", color: "#fff", fontSize: 16, fontWeight: 700, textDecoration: "none" }}
        >
          Compartir por WhatsApp
        </a>

        {amigos.length ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--t2)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 2 }}>
              Tus amigos
            </span>
            {amigos.map((a, i) => {
              const e = ESTADOS[a.estado] || ESTADOS.esperando;
              const texto = a.estado === "asignado"
                ? `Te descontamos ${money(club.premio_amigo)} de tu cuota${a.cuota_vence ? ` del ${fecha(a.cuota_vence)}` : ""}`
                : e.texto;
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: i ? "1px solid var(--div)" : "none" }}>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>{a.nombre}</span>
                    <span style={{ fontSize: 13, color: "var(--t2)" }}>{texto}</span>
                  </div>
                  <span
                    style={{
                      fontSize: 12, fontWeight: 700, padding: "4px 8px", borderRadius: 99, flexShrink: 0,
                      color: e.verde ? "var(--ok)" : "var(--t2)", background: e.verde ? "var(--ok-bg)" : "var(--bg)",
                    }}
                  >
                    {e.chip}
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
      <p style={{ fontSize: 12, color: "var(--t3)", lineHeight: 1.45, margin: "0 4px" }}>
        El descuento sale solo en la cuota: no tenés que hacer nada. Si traés varios amigos, va uno por cuota.
      </p>
    </div>
  );
}

/** 🎁 Para el amigo que vino recomendado: «Te recomendó Juan P. · $2.000 menos en tu cuota del 10/02». */
export function BienvenidaAmigo({ bienvenida }) {
  if (!bienvenida || bienvenida.estado !== "asignado") return null;
  return (
    <div
      style={{
        ...caja, margin: "0 16px 12px", padding: "14px 16px",
        display: "flex", gap: 14, alignItems: "center",
      }}
    >
      <Icono3D nombre="regalo" size={36} />
      <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
        <span style={{ fontSize: 15, fontWeight: 700 }}>
          {money(bienvenida.monto)} menos en tu cuota{bienvenida.cuota_vence ? ` del ${fecha(bienvenida.cuota_vence)}` : ""}
        </span>
        <span style={{ fontSize: 13, color: "var(--t2)" }}>
          Te recomendó {bienvenida.te_recomendo}{String(bienvenida.te_recomendo || "").endsWith(".") ? "" : "."} ¡Bienvenido a Thames!
        </span>
      </span>
    </div>
  );
}
