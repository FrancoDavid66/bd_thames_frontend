// src/pages/MediacionesPage.jsx
//
// 🏛️ MEDIACIONES (04/12/2026, pedido de Franco) — ruta /mediaciones.
// Las audiencias de mediación se hacen en la oficina de 5 Esquinas: acá está la agenda de TODAS
// (de todas las oficinas) para saber a quién se recibe cada día.
// Diseño tomado de la vista «Agenda» de Google Calendar, con los colores de THAMES:
//   · a la izquierda, el día (número grande; el de HOY en azul);
//   · a la derecha, cada audiencia: hora, cliente, patente, compañía del otro, oficina y teléfono.
// Botón «📋 Copiar para WhatsApp»: arma la lista como la manda Franco (📅 … 🗓️ LUNES 14/12 • 13:30 · …).
// Los datos salen del siniestro: día y hora los carga el abogado con el botón «Mediación».
// La ven: el admin, el abogado y la gente de 5 Esquinas (ver siniestros/mediaciones.py).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { HiRefresh, HiSearch, HiPhone, HiExternalLink, HiClipboardCopy } from "react-icons/hi";
import { FaWhatsapp } from "react-icons/fa";
import { pedirMediaciones } from "../services/mediaciones";
import { linkTel, linkWhatsApp } from "../components/gestoria/gestoriaUtils";

const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre",
  "octubre", "noviembre", "diciembre"];

const CAJA = "rounded-2xl border border-linea dark:border-linea-dark bg-card dark:bg-card-dark";
const SUAVE = "text-suave dark:text-suave-dark";
const TITULO = "text-titulo dark:text-titulo-dark";

// 🎨 Un color por oficina (la barrita de la izquierda de cada audiencia y su etiqueta).
const COLOR_OFICINA = {
  "5 Esquinas": { barra: "bg-duo-azul", chip: "bg-duo-azul/10 text-duo-azul" },
  "El Talita": { barra: "bg-duo-violeta", chip: "bg-duo-violeta/10 text-duo-violeta" },
  "Km 39": { barra: "bg-duo-verde", chip: "bg-duo-verde/10 text-duo-verde" },
  Axion: { barra: "bg-duo-amarillo", chip: "bg-duo-amarillo/15 text-amber-700 dark:text-duo-amarillo" },
};
const COLOR_OTRA = { barra: "bg-slate-400", chip: "bg-slate-400/15 text-slate-600 dark:text-slate-300" };

const MODALIDAD = {
  PRESENCIAL: { txt: "🏢 Presencial", cls: "bg-duo-verde/10 text-duo-verde" },
  VIRTUAL: { txt: "💻 Virtual", cls: "bg-duo-azul/10 text-duo-azul" },
};

/** "2026-12-14" → Date local (sin correrse por la zona horaria). */
const aFecha = (ymd) => new Date(`${ymd}T00:00:00`);
const ymdHoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const ddmm = (ymd) => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}`;

/** «1127832600» → «11 2783-2600» (como lo escriben los chicos). */
function telLindo(t) {
  let d = String(t || "").replace(/\D/g, "");
  if (d.startsWith("549")) d = d.slice(3);
  else if (d.startsWith("54")) d = d.slice(2);
  if (d.length === 10 && d.startsWith("11")) return `11 ${d.slice(2, 6)}-${d.slice(6)}`;
  if (d.length === 10) return `${d.slice(0, 3)} ${d.slice(3, 6)}-${d.slice(6)}`;
  return d;
}

/** Cuántos días faltan: «Hoy», «Mañana», «en 10 días», «hace 3 días». */
function cuanto(ymd) {
  const dias = Math.round((aFecha(ymd) - aFecha(ymdHoy())) / 86400000);
  if (dias === 0) return "Hoy";
  if (dias === 1) return "Mañana";
  if (dias === -1) return "Ayer";
  return dias > 0 ? `en ${dias} días` : `hace ${-dias} días`;
}

/** 📋 La lista como la manda Franco por WhatsApp. */
function textoWhatsApp(filas) {
  if (!filas.length) return "";
  const meses = [...new Set(filas.map((f) => MESES[aFecha(f.fecha).getMonth()].toUpperCase()))];
  const abogados = [...new Set(filas.map((f) => f.abogado).filter(Boolean))];
  const cabeza = `📅 MEDIACIONES DE ${meses.join(" Y ")}${abogados.length === 1 ? ` · Dr. ${abogados[0]}` : ""} (${filas.length})`;
  const porDia = new Map();
  filas.forEach((f) => porDia.set(f.fecha, [...(porDia.get(f.fecha) || []), f]));
  const bloques = [...porDia.entries()].map(([dia, lista]) => {
    const titulo = `🗓️ ${DIAS[aFecha(dia).getDay()].toUpperCase()} ${ddmm(dia)}`;
    const renglones = lista.map((f) => [
      f.hora || "s/h", f.cliente, f.patente, f.compania ? `vs ${f.compania}` : "", f.oficina,
      f.telefono ? telLindo(f.telefono) : "SIN TELÉFONO",
    ].filter(Boolean).join(" · "));
    return [titulo, ...renglones.map((r) => `• ${r}`)].join("\n");
  });
  return [cabeza, ...bloques].join("\n\n");
}

function Segmentos({ opciones, valor, onChange }) {
  return (
    <div role="tablist" aria-label="Cuáles" className="inline-flex rounded-lg border border-linea dark:border-linea-dark bg-card dark:bg-card-dark p-0.5">
      {opciones.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={valor === o.id} onClick={() => onChange(o.id)}
          className={`h-8 rounded-md px-3 text-[13px] font-semibold transition-colors ${
            valor === o.id ? "bg-duo-azul text-white" : `${SUAVE} hover:text-titulo dark:hover:text-titulo-dark`}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Audiencia({ f }) {
  const color = COLOR_OFICINA[f.oficina] || COLOR_OTRA;
  const mod = MODALIDAD[f.modalidad];
  const wa = f.telefono ? linkWhatsApp(f.telefono) : "";
  const tel = f.telefono ? linkTel(f.telefono) : "";
  return (
    <li className={`${CAJA} relative flex gap-3 overflow-hidden py-3 pl-5 pr-3`}>
      <span aria-hidden className={`absolute inset-y-0 left-0 w-1.5 ${color.barra}`} />
      <div className="w-14 shrink-0 pt-0.5">
        <p className={`text-[17px] font-extrabold tabular-nums ${TITULO}`}>{f.hora || "—"}</p>
        <p className={`text-[11px] ${SUAVE}`}>hs</p>
      </div>
      <div className="min-w-0 flex-1">
        <Link to={`/siniestros?ver=${f.id}`} className={`block truncate text-[15px] font-bold hover:underline ${TITULO}`}
          title="Abrir el siniestro">
          {f.cliente}
        </Link>
        <p className={`mt-0.5 text-[13px] ${SUAVE}`}>
          <span className="font-semibold tracking-wide text-titulo dark:text-titulo-dark">{f.patente || "Sin patente"}</span>
          {f.compania ? <> · vs <span className="font-medium">{f.compania}</span></> : null}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {f.oficina && <span className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${color.chip}`}>{f.oficina}</span>}
          {mod
            ? <span className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${mod.cls}`}>{mod.txt}</span>
            : <span className={`rounded-full bg-slate-400/10 px-2 py-0.5 text-[11.5px] font-medium ${SUAVE}`}>Modalidad sin definir</span>}
          {f.modalidad === "VIRTUAL" && f.link && (
            <a href={f.link} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-duo-azul px-2 py-0.5 text-[11.5px] font-bold text-white">
              <HiExternalLink /> Link
            </a>
          )}
          {!f.telefono && <span className="rounded-full bg-duo-rojo/10 px-2 py-0.5 text-[11.5px] font-bold text-duo-rojo">SIN TELÉFONO</span>}
        </div>
      </div>
      {f.telefono && (
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className={`hidden text-[12.5px] tabular-nums sm:block ${SUAVE}`}>{telLindo(f.telefono)}</span>
          <div className="flex gap-1.5">
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" title={`WhatsApp a ${telLindo(f.telefono)}`}
                className="grid h-9 w-9 place-items-center rounded-full bg-[#25D366] text-[18px] text-white shadow-sm">
                <FaWhatsapp />
              </a>
            )}
            {tel && (
              <a href={tel} title={`Llamar al ${telLindo(f.telefono)}`}
                className="grid h-9 w-9 place-items-center rounded-full border border-linea dark:border-linea-dark text-[17px] text-titulo dark:text-titulo-dark">
                <HiPhone />
              </a>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

function Dia({ fecha, filas }) {
  const d = aFecha(fecha);
  const esHoy = fecha === ymdHoy();
  const falta = cuanto(fecha);
  return (
    <section className="flex gap-3 sm:gap-5">
      <div className="w-14 shrink-0 text-center sm:w-16">
        <p className={`text-[11.5px] font-bold uppercase ${esHoy ? "text-duo-azul" : SUAVE}`}>{DIAS[d.getDay()].slice(0, 3)}</p>
        <p className={`mx-auto mt-0.5 grid h-11 w-11 place-items-center rounded-full text-[22px] font-extrabold tabular-nums ${
          esHoy ? "bg-duo-azul text-white" : TITULO}`}>{d.getDate()}</p>
        <p className={`mt-0.5 text-[11px] ${SUAVE}`}>{MESES[d.getMonth()].slice(0, 3)}</p>
      </div>
      <div className="min-w-0 flex-1 pb-2">
        <p className={`mb-2 text-[13px] font-semibold ${SUAVE}`}>
          {DIAS[d.getDay()]} {ddmm(fecha)} · <span className={falta === "Hoy" || falta === "Mañana" ? "text-duo-azul" : ""}>{falta}</span>
          {" "}· {filas.length} {filas.length === 1 ? "audiencia" : "audiencias"}
        </p>
        <ul className="flex flex-col gap-2">
          {filas.map((f) => <Audiencia key={f.id} f={f} />)}
        </ul>
      </div>
    </section>
  );
}

export default function MediacionesPage() {
  const [cuando, setCuando] = useState("proximas");
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [buscar, setBuscar] = useState("");
  const [oficina, setOficina] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const r = await pedirMediaciones(cuando);
      setDatos(r.mediaciones || []);
    } catch (e) {
      setError(e?.response?.data?.detail || "No se pudo cargar la agenda. Probá de nuevo.");
    } finally {
      setCargando(false);
    }
  }, [cuando]);

  useEffect(() => { cargar(); }, [cargar]);

  const oficinas = useMemo(() => [...new Set((datos || []).map((f) => f.oficina).filter(Boolean))].sort(), [datos]);

  const filtradas = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (datos || []).filter((f) => (!oficina || f.oficina === oficina) && (!q
      || [f.cliente, f.patente, f.compania, f.telefono, f.oficina].some((x) => String(x || "").toLowerCase().includes(q))));
  }, [datos, buscar, oficina]);

  const porDia = useMemo(() => {
    const m = new Map();
    filtradas.forEach((f) => m.set(f.fecha, [...(m.get(f.fecha) || []), f]));
    return [...m.entries()];
  }, [filtradas]);

  const proxima = cuando === "proximas" ? filtradas[0] : null;
  const sinTelefono = filtradas.filter((f) => !f.telefono).length;
  const sinModalidad = filtradas.filter((f) => !f.modalidad).length;

  const copiar = async () => {
    const t = textoWhatsApp(filtradas);
    try {
      await navigator.clipboard.writeText(t);
      toast.success("📋 Copiada. Pegala en WhatsApp.");
    } catch {
      toast.error("No se pudo copiar. Probá de nuevo.");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-3 pb-24 pt-4 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className={`text-[22px] font-extrabold ${TITULO}`}>🏛️ Mediaciones</h1>
          <p className={`text-[13px] ${SUAVE}`}>Se hacen en la oficina de 5 Esquinas. Tocá el nombre para abrir el siniestro.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmentos valor={cuando} onChange={setCuando}
            opciones={[{ id: "proximas", label: "Próximas" }, { id: "pasadas", label: "Pasadas" }]} />
          <button type="button" onClick={cargar} disabled={cargando} title="Actualizar"
            className={`grid h-9 w-9 place-items-center rounded-lg border border-linea dark:border-linea-dark ${TITULO} disabled:opacity-50`}>
            <HiRefresh className={cargando ? "animate-spin" : ""} />
          </button>
          <button type="button" onClick={copiar} disabled={!filtradas.length}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-duo-verde px-3 text-[13px] font-bold text-white disabled:opacity-50">
            <HiClipboardCopy /> Copiar para WhatsApp
          </button>
        </div>
      </header>

      {datos && cuando === "proximas" && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className={`${CAJA} px-4 py-3`}>
            <p className={`text-[12px] font-medium ${SUAVE}`}>Audiencias</p>
            <p className={`text-[22px] font-bold tabular-nums ${TITULO}`}>{filtradas.length}</p>
          </div>
          <div className={`${CAJA} px-4 py-3`}>
            <p className={`text-[12px] font-medium ${SUAVE}`}>La próxima</p>
            <p className={`text-[15px] font-bold ${TITULO}`}>
              {proxima ? `${DIAS[aFecha(proxima.fecha).getDay()].slice(0, 3)} ${ddmm(proxima.fecha)} · ${proxima.hora}` : "—"}
            </p>
            {proxima && <p className={`truncate text-[11.5px] ${SUAVE}`}>{proxima.cliente}</p>}
          </div>
          <div className={`${CAJA} px-4 py-3`}>
            <p className={`text-[12px] font-medium ${SUAVE}`}>Sin teléfono</p>
            <p className={`text-[22px] font-bold tabular-nums ${sinTelefono ? "text-duo-rojo" : TITULO}`}>{sinTelefono}</p>
          </div>
          <div className={`${CAJA} px-4 py-3`}>
            <p className={`text-[12px] font-medium ${SUAVE}`}>Sin modalidad</p>
            <p className={`text-[22px] font-bold tabular-nums ${TITULO}`}>{sinModalidad}</p>
            <p className={`text-[11px] ${SUAVE}`}>Presencial o virtual</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label className={`${CAJA} flex h-10 min-w-[220px] flex-1 items-center gap-2 px-3`}>
          <HiSearch className={SUAVE} />
          <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar cliente, patente o compañía"
            className={`w-full bg-transparent text-[14px] outline-none ${TITULO}`} />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {["", ...oficinas].map((o) => (
            <button key={o || "todas"} type="button" onClick={() => setOficina(o)}
              className={`h-8 rounded-full px-3 text-[12.5px] font-semibold transition-colors ${
                oficina === o ? "bg-duo-azul text-white" : `border border-linea dark:border-linea-dark ${SUAVE}`}`}>
              {o || "Todas"}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="rounded-xl bg-duo-rojo/10 px-4 py-3 text-[13.5px] font-semibold text-duo-rojo">{error}</p>}
      {!datos && !error && <p className={`py-10 text-center text-[14px] ${SUAVE}`}>Cargando la agenda…</p>}
      {datos && !porDia.length && !error && (
        <div className={`${CAJA} px-4 py-10 text-center`}>
          <p className="text-[32px]">🏛️</p>
          <p className={`mt-1 text-[15px] font-semibold ${TITULO}`}>
            {buscar || oficina ? "No hay audiencias con ese filtro" : cuando === "proximas" ? "No hay mediaciones por delante" : "Todavía no pasó ninguna"}
          </p>
          <p className={`text-[13px] ${SUAVE}`}>Se cargan desde el siniestro, con el botón «Mediación».</p>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {porDia.map(([fecha, filas]) => <Dia key={fecha} fecha={fecha} filas={filas} />)}
      </div>
    </div>
  );
}
