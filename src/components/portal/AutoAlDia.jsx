// src/components/portal/AutoAlDia.jsx
//
// 🚗 «SU AUTO AL DÍA» (Franco 30/12/2026)
//
//    El cliente carga los 5 papeles de su auto: licencia, VTV, cédula verde,
//    título o 08 y las 4 fotos. Saca la foto, la IA la lee (vencimiento,
//    patente, titular) y la oficina la aprueba. Con los 5 al día, su cuota
//    NRE sale $2.000 más barata (moto $1.000).
//
//    Si la IA no puede leer la foto, le pide otra con mejor calidad o que
//    ponga la fecha a mano (Franco: "que le pida una foto de mejor calidad o
//    que la coloque a mano").
//
//    Inspirado en Mi Argentina (los documentos del auto) y en las tarjetas de
//    Apple Wallet, con los colores del portal. Al cliente se le habla de usted.

import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { uploadToCloudinary } from "../../utils/cloudinary";
import { comprimirImagen } from "../../utils/comprimirImagen";
import { IconAtras } from "./Iconos";
import { waLink } from "./utils";
import { SlotFoto } from "./MiPerfil";

const plata = (n) => `$ ${Number(n || 0).toLocaleString("es-AR")}`;

const CHIP = {
  ok: { txt: "Al día", bg: "var(--ok-bg)", fg: "var(--ok)" },
  vence: { txt: "Vence pronto", bg: "var(--wa-bg)", fg: "var(--wa)" },
  vencido: { txt: "Vencido", bg: "var(--al-bg)", fg: "var(--al)" },
  revision: { txt: "En revisión", bg: "#EAF0FB", fg: "#1F4FA8" },
  rechazado: { txt: "Otra foto", bg: "var(--wa-bg)", fg: "var(--wa)" },
  falta: { txt: "Falta cargar", bg: "var(--bg)", fg: "var(--t2)" },
};

function Icono({ tipo }) {
  const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  if (tipo === "LICENCIA") return <svg {...p}><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="8.5" cy="11" r="2" /><path d="M6 15.5c.6-1.2 1.6-1.8 2.5-1.8s1.9.6 2.5 1.8M14 10h4M14 13.5h3" /></svg>;
  if (tipo === "VTV") return <svg {...p}><path d="M12 3l7 3v5.5c0 4.3-3 7.7-7 9.5-4-1.8-7-5.2-7-9.5V6l7-3z" /><path d="M8.8 12.2l2.2 2.2 4.3-4.4" /></svg>;
  if (tipo === "CEDULA") return <svg {...p}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M7 14.5h10M8.2 14.5l1.2-3h5.2l1.2 3" /></svg>;
  if (tipo === "TITULO") return <svg {...p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></svg>;
  return <svg {...p}><path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13" r="3.5" /></svg>;
}

function Chapa({ patente }) {
  return (
    <span style={{ background: "#fff", color: "#17171A", borderRadius: 5, fontSize: 12, fontWeight: 800, letterSpacing: ".08em", padding: "3px 7px 2px", borderTop: "4px solid #1F4FA8" }}>
      {patente}
    </span>
  );
}

/* 🎯 La tarjeta de entrada (en «Mi perfil» y arriba de «Mis seguros»). */
/** 🚗 30/12/2026 (Franco): «Poné tu Gol al día», con el MODELO y no la patente.
 *  «GOL TREND 1.6» → «Gol». Sin modelo → la marca; sin nada → la patente. */
function nombreDelAuto(auto) {
  const palabra = String(auto?.modelo || "").trim().split(/\s+/)[0]
    || String(auto?.auto || "").trim().split(/\s+/).slice(-1)[0] || "";
  if (!palabra) return auto?.patente || "auto";
  return palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase();
}

export function TarjetaAutoAlDia({ auto, onAbrir, compacta = false }) {
  if (!auto) return null;
  const pct = Math.round((auto.al_dia / auto.total) * 100);
  return (
    <button
      type="button"
      onClick={onAbrir}
      style={{
        margin: compacta ? "0 16px 12px" : 0, width: compacta ? "calc(100% - 32px)" : "100%", textAlign: "left",
        background: "var(--card)", border: "var(--lista-borde)", borderRadius: 18, boxShadow: "var(--lista-sombra)",
        padding: "14px 16px", display: "flex", gap: 14, alignItems: "center", cursor: "pointer",
        fontFamily: "inherit", color: "var(--t1)",
      }}
    >
      <span
        style={{
          width: 46, height: 46, borderRadius: "50%", flexShrink: 0,
          background: auto.descuento_activo ? "var(--ok)" : `conic-gradient(var(--m) 0 ${pct}%, var(--div) ${pct}% 100%)`,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}
      >
        <span style={{ width: 36, height: 36, borderRadius: "50%", background: auto.descuento_activo ? "var(--ok)" : "var(--card)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12.5, fontWeight: 800, color: auto.descuento_activo ? "#fff" : "var(--m)" }}>
          {auto.descuento_activo ? "✓" : `${auto.al_dia}/${auto.total}`}
        </span>
      </span>
      <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
        <span style={{ fontSize: 15, fontWeight: 700 }}>
          {auto.descuento_activo ? `Tu ${nombreDelAuto(auto)} está al día` : `Poné tu ${nombreDelAuto(auto)} al día`}
        </span>
        <span style={{ fontSize: 13, color: "var(--t2)" }}>
          {auto.descuento_activo
            ? `Pagás ${plata(auto.precio_con_descuento)} en vez de ${plata(auto.precio)}`
            : `Cargá tus papeles y pagá ${plata(auto.descuento)} menos por cuota`}
        </span>
      </span>
    </button>
  );
}

/* 📄 La hoja de abajo para cargar UN papel. */
function HojaPapel({ papel, auto, portalBase, token, fotosAuto, waOficina, nombreCliente, onListo, onCerrar, onFotos }) {
  const inputCamara = useRef(null);
  const inputArchivo = useRef(null);
  const [paso, setPaso] = useState("nada"); // nada · leyendo · ok · mala · mano · enviando
  const [lectura, setLectura] = useState(null);
  const [vence, setVence] = useState("");

  const esFotos = papel.tipo === "FOTOS";
  const fotosDelAuto = (fotosAuto || []).find((f) => (f.patente || "").replace(/\s/g, "") === (auto.patente || "").replace(/\s/g, ""));

  const elegir = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPaso("leyendo");
    try {
      const archivo = file.type.startsWith("image/") ? await comprimirImagen(file) : file;
      const up = await uploadToCloudinary(archivo, "portal/papeles");
      const res = await fetch(`${portalBase}/${token}/auto-al-dia/leer/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poliza_id: auto.poliza_id, tipo: papel.tipo, url: up.secure_url, public_id: up.public_id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.detail || "No se pudo subir");
      setLectura(json);
      setVence("");
      setPaso(json.legible ? "ok" : "mala");
    } catch (err) {
      console.error("[portal] auto al día:", err);
      toast.error(err?.message || "No se pudo subir. Pruebe de nuevo.");
      setPaso("nada");
    }
  };

  const enviar = async () => {
    if (!lectura?.papel_id) return;
    if (paso === "mano" && papel.con_vencimiento && !vence) { toast.error("Ponga la fecha de vencimiento."); return; }
    setPaso("enviando");
    try {
      const res = await fetch(`${portalBase}/${token}/auto-al-dia/${lectura.papel_id}/enviar/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(vence ? { vence } : {}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.detail || "No se pudo enviar");
      toast.success("¡Listo! La oficina lo revisa en el día.");
      onListo?.(json.auto_al_dia || []);
    } catch (err) {
      toast.error(err?.message || "No se pudo enviar.");
      setPaso(vence ? "mano" : "ok");
    }
  };

  const puedeEnviar = paso === "ok" || paso === "mano";
  const msgGestoria = `Hola, soy ${nombreCliente || ""}. Quiero que me gestionen la VTV del ${auto.patente}.`;
  const wa = waLink(waOficina, msgGestoria);

  const boton = (bg, fg) => ({
    flex: 1, textAlign: "center", border: "none", borderRadius: 12, padding: "14px 8px", fontSize: 15, fontWeight: 700,
    background: bg, color: fg, cursor: "pointer", fontFamily: "inherit",
  });

  return (
    <div role="dialog" aria-modal="true" aria-label={papel.nombre} onClick={onCerrar}
         style={{ position: "fixed", inset: 0, zIndex: 170, background: "rgba(23,23,26,.45)", display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div onClick={(e) => e.stopPropagation()}
           style={{ maxWidth: 412, width: "100%", margin: "0 auto", background: "var(--card)", borderRadius: "22px 22px 0 0", padding: "10px 20px calc(22px + env(safe-area-inset-bottom))", display: "flex", flexDirection: "column", gap: 14, maxHeight: "92dvh", overflowY: "auto" }}>
        <div style={{ width: 40, height: 5, borderRadius: 3, background: "var(--div)", alignSelf: "center" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: 21, fontWeight: 800 }}>{papel.nombre}</h2>
          <button type="button" onClick={onCerrar} aria-label="Cerrar"
                  style={{ width: 44, height: 44, border: "none", background: "none", color: "var(--t2)", cursor: "pointer", fontSize: 22 }}>×</button>
        </div>
        <div style={{ fontSize: 14.5, lineHeight: 1.45, color: "var(--t2)", marginTop: -8 }}>{papel.ayuda}</div>
        {papel.estado === "rechazado" && papel.motivo ? (
          <div style={{ fontSize: 14, color: "var(--wa)", background: "var(--wa-bg)", borderRadius: 12, padding: "10px 12px" }}>
            La oficina pidió otra foto: {papel.motivo}
          </div>
        ) : null}

        {esFotos ? (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              {(fotosDelAuto?.fotos || []).map((f) => (
                <SlotFoto key={f.tipo} foto={f} polizaId={fotosDelAuto.poliza_id} portalBase={portalBase} token={token} onActualizado={onFotos} />
              ))}
            </div>
            <button type="button" onClick={onCerrar} style={boton("var(--m)", "#fff")}>Listo</button>
          </>
        ) : (
          <>
            {paso === "nada" ? (
              <div style={{ border: "2px dashed var(--div)", borderRadius: 16, padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", gap: 10 }}>
                  <button type="button" onClick={() => inputCamara.current?.click()} style={boton("var(--m-soft)", "var(--m)")}>Sacar foto</button>
                  <button type="button" onClick={() => inputArchivo.current?.click()} style={boton("var(--bg)", "var(--t1)")}>Subir archivo</button>
                </div>
                <div style={{ fontSize: 13.5, color: "var(--t2)", textAlign: "center" }}>No tiene que escribir nada: leemos la foto por usted.</div>
              </div>
            ) : null}

            {paso === "leyendo" || paso === "enviando" ? (
              <div style={{ background: "var(--bg)", borderRadius: 16, padding: 18, fontSize: 15, fontWeight: 700 }}>
                {paso === "leyendo" ? "Leyendo la foto…" : "Enviando…"}
              </div>
            ) : null}

            {paso === "ok" ? (
              <div style={{ background: "var(--ok-bg)", border: "1px solid var(--ok-br)", borderRadius: 16, padding: 14, display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontSize: 15.5, fontWeight: 800, color: "var(--ok)" }}>✓ Leímos la foto</div>
                {(lectura?.leido || []).map((l) => (
                  <div key={l.k} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 14.5 }}>
                    <span style={{ color: "var(--t2)" }}>{l.k}</span><b>{l.v}</b>
                  </div>
                ))}
              </div>
            ) : null}

            {paso === "mala" ? (
              <div style={{ background: "var(--wa-bg)", border: "1px solid var(--wa-br)", borderRadius: 16, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ fontSize: 15.5, fontWeight: 800, color: "var(--wa)" }}>No pudimos leer la foto</div>
                <div style={{ fontSize: 14, lineHeight: 1.4, color: "var(--t1)" }}>Puede estar movida, con reflejo o con poca luz. Sáquela de nuevo con buena luz y el papel derecho.</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" onClick={() => inputCamara.current?.click()} style={boton("var(--wa)", "#fff")}>Sacar otra foto</button>
                  <button type="button" onClick={() => setPaso("mano")} style={{ ...boton("var(--card)", "var(--wa)"), border: "1.5px solid var(--wa-br)" }}>
                    {papel.con_vencimiento ? "Poner la fecha a mano" : "Enviarla igual"}
                  </button>
                </div>
              </div>
            ) : null}

            {paso === "mano" ? (
              <>
                {papel.con_vencimiento ? (
                  <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, fontWeight: 700, color: "var(--t2)", textTransform: "uppercase", letterSpacing: ".06em" }}>
                    ¿Hasta cuándo vence?
                    <input type="date" value={vence} onChange={(e) => setVence(e.target.value)}
                           style={{ height: 46, borderRadius: 12, border: "1px solid var(--div)", padding: "0 12px", fontSize: 16, color: "var(--t1)", background: "var(--bg)", fontFamily: "inherit", boxSizing: "border-box", width: "100%" }} />
                  </label>
                ) : null}
                <div style={{ fontSize: 13.5, color: "var(--t2)" }}>La oficina la va a revisar con la foto antes de aprobarla.</div>
              </>
            ) : null}

            <button type="button" onClick={enviar} disabled={!puedeEnviar}
                    style={{ ...boton(puedeEnviar ? "var(--m)" : "var(--div)", puedeEnviar ? "#fff" : "var(--t2)"), flex: "none", padding: 15, fontSize: 16, fontWeight: 800, cursor: puedeEnviar ? "pointer" : "default" }}>
              Enviar a revisar
            </button>

            {papel.tipo === "VTV" && (papel.estado === "vence" || papel.estado === "vencido") && wa ? (
              <a href={wa} target="_blank" rel="noreferrer"
                 style={{ textAlign: "center", borderRadius: 14, padding: 13, fontSize: 15, fontWeight: 700, color: "var(--wa)", background: "var(--wa-bg)", textDecoration: "none" }}>
                ¿No la renovó? Que se la gestionemos
              </a>
            ) : null}

            <input ref={inputCamara} type="file" accept="image/*" capture="environment" onChange={elegir} style={{ display: "none" }} />
            <input ref={inputArchivo} type="file" accept="image/*,application/pdf" onChange={elegir} style={{ display: "none" }} />
          </>
        )}
      </div>
    </div>
  );
}

/* 🚗 La pantalla completa de un auto. */
export default function AutoAlDia({ auto, portalBase, token, fotosAuto, waOficina, nombreCliente, onCerrar, onActualizado }) {
  const [abierto, setAbierto] = useState(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  if (!auto) return null;
  const papelAbierto = abierto ? auto.papeles.find((p) => p.tipo === abierto) : null;
  const pct = Math.round((auto.al_dia / auto.total) * 100);

  const recargar = async (fotos) => {
    try {
      const res = await fetch(`${portalBase}/${token}/auto-al-dia/`);
      const json = await res.json();
      onActualizado?.({ auto_al_dia: json.auto_al_dia || [], ...(fotos ? { fotos_auto: fotos } : {}) });
    } catch { /* se ve en la próxima carga */ }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Su auto al día" className="portal-fadein"
         style={{ position: "fixed", inset: 0, zIndex: 150, background: "var(--shell)", overflowY: "auto", WebkitOverflowScrolling: "touch" }}>
      <div style={{ maxWidth: 412, margin: "0 auto", minHeight: "100dvh", background: "var(--bg)", paddingBottom: 36 }}>
        <header style={{ background: "var(--m-head)", color: "#fff", padding: "calc(8px + env(safe-area-inset-top)) 12px 52px" }}>
          <button type="button" onClick={onCerrar}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, padding: "0 10px 0 4px", background: "none", border: "none", color: "#fff", fontFamily: "inherit", fontSize: 16, fontWeight: 600, cursor: "pointer" }}>
            <IconAtras size={20} /> Volver
          </button>
          <div style={{ padding: "2px 8px 0", display: "flex", flexDirection: "column", gap: 6 }}>
            <h1 style={{ margin: 0, fontSize: 27, fontWeight: 800, lineHeight: 1.15 }}>Su auto al día</h1>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15, flexWrap: "wrap" }}>
              <span>{[auto.auto, auto.anio].filter(Boolean).join(" · ")}</span>
              <Chapa patente={auto.patente} />
            </div>
          </div>
        </header>

        <main style={{ padding: "0 16px", marginTop: -38, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ borderRadius: 18, padding: "16px 18px", color: "#fff", background: "var(--tarj)", boxShadow: "var(--tarj-sombra)" }}>
            {auto.descuento_activo ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>¡Su auto está al día!</div>
                <div style={{ background: "rgba(255,255,255,.14)", borderRadius: 12, padding: "10px 12px", display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontSize: 14 }}>Cada cuota</span>
                  <span><s style={{ fontSize: 14, opacity: .75 }}>{plata(auto.precio)}</s> <b style={{ fontSize: 20 }}>{plata(auto.precio_con_descuento)}</b></span>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontSize: 18, fontWeight: 800 }}>{auto.al_dia} de {auto.total} papeles al día</span>
                  <span style={{ fontSize: 13, opacity: .9 }}>{pct}%</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: "rgba(255,255,255,.25)", margin: "10px 0 12px", overflow: "hidden" }}>
                  <div style={{ height: 8, borderRadius: 4, background: "#fff", width: `${pct}%` }} />
                </div>
                <div style={{ fontSize: 14, lineHeight: 1.4 }}>
                  Complete los {auto.total} y pague <b>{plata(auto.descuento)} menos</b> en cada cuota
                  {auto.precio ? <>: de {plata(auto.precio)} a <b>{plata(auto.precio_con_descuento)}</b></> : null}.
                </div>
              </>
            )}
          </div>

          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--t2)", textTransform: "uppercase", letterSpacing: ".06em", padding: "8px 4px 0" }}>Sus papeles</div>

          {auto.papeles.map((p) => {
            const chip = CHIP[p.estado] || CHIP.falta;
            const detalle = p.detalle || (p.estado === "falta" ? "Tóquelo para cargarlo" : "");
            return (
              <button key={p.tipo} type="button" onClick={() => setAbierto(p.tipo)}
                      style={{ background: "var(--card)", border: "var(--lista-borde)", borderRadius: 16, padding: "11px 14px", display: "flex", gap: 12, alignItems: "center", boxShadow: "var(--lista-sombra)", cursor: "pointer", fontFamily: "inherit", color: "var(--t1)", textAlign: "left" }}>
                <span style={{ width: 40, height: 40, borderRadius: 12, background: "var(--m-soft)", color: "var(--m)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Icono tipo={p.tipo} />
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontSize: 16, fontWeight: 700 }}>{p.nombre}</span>
                  <span style={{ display: "block", fontSize: 13.5, color: "var(--t2)", marginTop: 2 }}>{detalle}</span>
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, borderRadius: 99, padding: "4px 9px", whiteSpace: "nowrap", background: chip.bg, color: chip.fg }}>
                  {p.estado === "vence" && p.dias != null ? `Vence en ${p.dias} días` : chip.txt}
                </span>
              </button>
            );
          })}

          <p style={{ margin: "6px 4px 0", fontSize: 13.5, lineHeight: 1.45, color: "var(--t2)" }}>
            La oficina revisa cada papel en el día. Si algo se vence, el descuento se pausa hasta que lo renueve.
            Y si algún día choca, ya tenemos sus papeles: el reclamo arranca el mismo día.
          </p>
        </main>
      </div>

      {papelAbierto ? (
        <HojaPapel
          papel={papelAbierto}
          auto={auto}
          portalBase={portalBase}
          token={token}
          fotosAuto={fotosAuto}
          waOficina={waOficina}
          nombreCliente={nombreCliente}
          onCerrar={() => { setAbierto(null); if (papelAbierto.tipo === "FOTOS") recargar(); }}
          onListo={(lista) => { setAbierto(null); onActualizado?.({ auto_al_dia: lista }); }}
          onFotos={(fotos) => recargar(fotos)}
        />
      ) : null}
    </div>
  );
}
