// src/components/portal/TabsPortal.jsx
//
// 📱 El menú de abajo, fijo. Es lo que hace que el portal se sienta una app
//    y no una página larga.
//
// 🔑 Dos detalles del mockup:
//    · La línea indicadora va ARRIBA del tab activo (pegada al borde),
//      no abajo. Es lo que hacen las apps de banco.
//    · 30/12/2026: íconos 3D; el del tab activo va a color y el resto en gris.

import Icono3D from "./Icono3D";

/* 🎨 30/12/2026: íconos 3D de colores (Franco: «los de línea son insulsos»). La pestaña elegida
   va a color y un poquito más grande; las otras, en gris. La grúa es el botón SOS: parado en la
   banquina se entiende al toque que es para pedir auxilio. */

/* 🎯 TRES pestañas fijas + la grúa, que va solo si hay a quién llamar.
   "Inicio" y "Seguros" mostraban la misma lista — Inicio le agregaba el
   resumen arriba y nada más. Fusionadas: el resumen queda en el header y
   los seguros abajo.

   🚨 LA GRÚA TIENE PESTAÑA PROPIA.
      Antes vivía adentro de la ficha de cada auto: para llegar había que
      entrar al portal, elegir el auto y bajar. Tres pasos parado en la
      banquina. Ahora es un toque desde donde esté.

      Y de paso, sacarla del detalle deja el pago vencido arriba de todo,
      que es lo que tiene que pesar cuando el cliente entra tranquilo.

      Si NINGÚN auto tiene grúa cargada (todo NRE), la pestaña no aparece:
      un botón que no llama a ningún lado es peor que no tenerlo. */
/* 🎁 "Mi perfil" (28/10/2026): el cliente ve y completa sus datos. Si su
   oficina está en el Club Thames, ahí también están sus beneficios.
   Lleva un puntito rojo mientras le falten datos. */
const TABS = [
  { id: "seguros", ic: "seguro",  label: "Mis seguros" },
  { id: "pagos",   ic: "pagos",   label: "Pagos" },
  { id: "grua",    ic: "grua",    label: "Grúa" },
  { id: "papeles", ic: "papeles", label: "Papeles" },
  { id: "perfil",  ic: "perfil",  label: "Mi perfil" },
];

export default function TabsPortal({
  activa, onChange, vencidos = 0, totalSeguros = 1, mostrarGrua = false,
  perfilIncompleto = false,
}) {
  const tabs = mostrarGrua ? TABS : TABS.filter((t) => t.id !== "grua");

  return (
    <nav
      style={{
        position: "fixed", bottom: 0, left: 0, right: 0, maxWidth: 412,
        margin: "0 auto", background: "var(--card)",
        borderTop: "1px solid var(--div)", display: "flex", zIndex: 50,
        paddingBottom: "env(safe-area-inset-bottom)",
        boxShadow: "0 -6px 20px rgba(0,0,0,.09)",
      }}
    >
      {tabs.map(({ id, ic, label }) => {
        const on = activa === id;
        // Con un solo seguro, el plural suena raro.
        const texto = id === "seguros" && totalSeguros === 1 ? "Mi seguro" : label;

        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            style={{
              flex: 1, background: "none", border: "none", padding: "9px 4px",
              cursor: "pointer", fontFamily: "inherit", display: "flex",
              flexDirection: "column", alignItems: "center", gap: 4,
              position: "relative", color: on ? "var(--m)" : "var(--t3)",
            }}
          >
            {/* La línea va ARRIBA, pegada al borde del menú. */}
            {/* Siempre montada, con ancho 0 cuando no está activa: así la
                transición tiene de dónde a dónde ir. Si se montara y
                desmontara, aparecería de golpe. */}
            <span
              style={{
                position: "absolute", top: 0, left: "50%",
                transform: "translateX(-50%)", width: on ? 28 : 0, height: 3,
                borderRadius: "0 0 3px 3px", background: "var(--m)",
                transition: "width .24s cubic-bezier(.3,.8,.3,1)",
              }}
            />

            <span
              style={{
                display: "flex", height: 28, alignItems: "center", justifyContent: "center",
                // El ícono activo sube 1px: se nota sin ensuciar.
                transform: on ? "translateY(-1px)" : "none",
                transition: "transform .2s cubic-bezier(.3,.8,.3,1)",
              }}
            >
              <Icono3D nombre={ic} size={on ? 27 : 25} apagado={!on} />
            </span>

            <span style={{ fontSize: 11.5, fontWeight: on ? 700 : 500, letterSpacing: "-.01em" }}>
              {texto}
            </span>

            {id === "perfil" && perfilIncompleto ? (
              <span
                aria-label="Faltan datos"
                style={{
                  position: "absolute", top: 7, right: "calc(50% - 15px)",
                  width: 8, height: 8, borderRadius: "50%", background: "var(--al)",
                }}
              />
            ) : null}

            {id === "pagos" && vencidos > 0 ? (
              <span
                className="portal-latido"
                style={{
                  position: "absolute", top: 5, right: "calc(50% - 19px)",
                  minWidth: 17, height: 17, padding: "0 4px", borderRadius: 9,
                  background: "var(--al)", color: "#fff", fontSize: 10.5,
                  fontWeight: 700, display: "flex", alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {vencidos}
              </span>
            ) : null}
          </button>
        );
      })}
    </nav>
  );
}