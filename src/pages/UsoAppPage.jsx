// src/pages/UsoAppPage.jsx
//
// 📊 USO DE LA APP (02/12/2026, pedido de Franco) — SOLO ADMIN, ruta /uso.
// Diseño tomado de «Tiempo en pantalla» del iPhone, con los colores de THAMES:
//   · arriba, el promedio por día y las barras de cada día;
//   · «Lo más usado»: cada sección con su barra, minutos activos, visitas, minutos por visita y clics;
//   · «Nadie entra»: las secciones sin visitas en el período;
//   · por oficina, por persona, horas del día y botones más tocados.
// Los datos los junta solo src/hooks/useRegistroUso.js (tiempo ACTIVO: sin contar la compu quieta).
// Por defecto NO cuenta a los administradores (se ve cómo la usan los chicos); «Incluirme» los suma.
import { useCallback, useEffect, useMemo, useState } from "react";
import { HiChartBar, HiRefresh } from "react-icons/hi";
import { pedirUso } from "../services/uso";

const PERIODOS = [
  { id: 1, label: "Hoy" },
  { id: 7, label: "7 días" },
  { id: 30, label: "30 días" },
];
const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** 135 → «2 h 15 min» · 12.4 → «12 min» · 0.5 → «menos de 1 min» */
function tiempo(min) {
  const m = Math.round(Number(min) || 0);
  if (m < 1) return Number(min) > 0 ? "menos de 1 min" : "0 min";
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (!h) return `${r} min`;
  return r ? `${h} h ${r} min` : `${h} h`;
}

const n = (x) => Number(x || 0).toLocaleString("es-AR");

const CAJA = "rounded-2xl border border-linea dark:border-linea-dark bg-card dark:bg-card-dark";
const TITULO = "text-[15px] font-semibold text-titulo dark:text-titulo-dark";
const SUAVE = "text-suave dark:text-suave-dark";

function Segmentos({ opciones, valor, onChange }) {
  return (
    <div role="tablist" aria-label="Período" className="inline-flex rounded-lg border border-linea dark:border-linea-dark bg-card dark:bg-card-dark p-0.5">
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

function Dato({ titulo, valor, ayuda }) {
  return (
    <div className={`${CAJA} px-4 py-3`}>
      <p className={`text-[12px] font-medium ${SUAVE}`}>{titulo}</p>
      <p className="mt-0.5 text-[22px] font-bold tabular-nums text-titulo dark:text-titulo-dark">{valor}</p>
      {ayuda && <p className={`text-[11.5px] ${SUAVE}`}>{ayuda}</p>}
    </div>
  );
}

/** Columnas finitas con tooltip al pasar el mouse (o tocar). Una sola serie → un solo color. */
function Columnas({ datos, alto = 120, etiqueta, valorDe, tooltipDe, cadaCuanto = 1 }) {
  const [activo, setActivo] = useState(null);
  const max = Math.max(1, ...datos.map(valorDe));
  return (
    <div className="relative">
      <div className="flex items-end gap-[2px]" style={{ height: alto }} onMouseLeave={() => setActivo(null)}>
        {datos.map((d, i) => {
          const v = valorDe(d);
          const h = v > 0 ? Math.max(3, Math.round((v / max) * (alto - 4))) : 0;
          return (
            <button key={i} type="button" aria-label={tooltipDe(d)}
              onMouseEnter={() => setActivo(i)} onFocus={() => setActivo(i)} onClick={() => setActivo(i)}
              className="group relative flex h-full flex-1 items-end justify-center focus:outline-none">
              <span className={`block w-full max-w-[28px] rounded-t-[4px] transition-colors ${
                activo === i ? "bg-duo-azul" : "bg-duo-azul/70 group-hover:bg-duo-azul"}`} style={{ height: h }} />
            </button>
          );
        })}
      </div>
      <div className="mt-1 flex gap-[2px] border-t border-linea dark:border-linea-dark pt-1">
        {datos.map((d, i) => (
          <span key={i} className={`flex-1 text-center text-[10.5px] tabular-nums ${SUAVE}`}>
            {i % cadaCuanto === 0 ? etiqueta(d) : ""}
          </span>
        ))}
      </div>
      {activo !== null && datos[activo] && (
        <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full rounded-lg bg-titulo dark:bg-card-dark px-2.5 py-1.5 text-[12px] font-medium text-white shadow-lg dark:border dark:border-linea-dark">
          {tooltipDe(datos[activo])}
        </div>
      )}
    </div>
  );
}

/** Lista con barra (como «Lo más usado» del iPhone). La barra es el valor; el número va escrito al lado. */
function Ranking({ filas, max, titulo, detalle, valor }) {
  return (
    <ul className="flex flex-col divide-y divide-linea dark:divide-linea-dark">
      {filas.map((f, i) => (
        <li key={`${titulo(f)}-${i}`} className="flex flex-col gap-1 py-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="truncate text-[14px] font-semibold text-titulo dark:text-titulo-dark">
              <span className={`mr-1.5 inline-block w-5 text-right text-[12px] tabular-nums ${SUAVE}`}>{i + 1}</span>
              {titulo(f)}
            </span>
            <span className="shrink-0 text-[13.5px] font-semibold tabular-nums text-titulo dark:text-titulo-dark">{valor(f)}</span>
          </div>
          <div className="ml-[26px] h-[6px] overflow-hidden rounded-full bg-surface dark:bg-surface-dark">
            <div className="h-full rounded-full bg-duo-azul" style={{ width: `${Math.max(2, Math.round((100 * f._v) / (max || 1)))}%` }} />
          </div>
          {detalle && <p className={`ml-[26px] text-[12px] ${SUAVE}`}>{detalle(f)}</p>}
        </li>
      ))}
    </ul>
  );
}

export default function UsoAppPage() {
  const [dias, setDias] = useState(7);
  const [oficina, setOficina] = useState("");
  const [usuario, setUsuario] = useState("");
  const [conAdmin, setConAdmin] = useState(false);
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    const hasta = new Date();
    const desde = new Date();
    desde.setDate(hasta.getDate() - (dias - 1));
    try {
      setDatos(await pedirUso({ desde: ymd(desde), hasta: ymd(hasta), oficina, usuario, con_admin: conAdmin ? 1 : 0 }));
    } catch (e) {
      setError(e?.response?.data?.detail || "No se pudo traer el uso de la app.");
    } finally {
      setCargando(false);
    }
  }, [dias, oficina, usuario, conAdmin]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const t = datos?.totales;
  const porDia = datos?.por_dia || [];
  const diasConUso = porDia.filter((d) => d.minutos > 0).length || 1;
  const secciones = useMemo(() => (datos?.secciones || []).map((s) => ({ ...s, _v: s.minutos })), [datos]);
  const maxSec = Math.max(0, ...secciones.map((s) => s._v));
  const oficinas = useMemo(() => (datos?.oficinas || []).map((o) => ({ ...o, _v: o.minutos })), [datos]);
  const maxOfi = Math.max(0, ...oficinas.map((o) => o._v));
  const botones = useMemo(() => (datos?.botones || []).slice(0, 15).map((b) => ({ ...b, _v: b.clics })), [datos]);
  const maxBot = Math.max(0, ...botones.map((b) => b._v));
  const vacio = datos && !secciones.length;

  const select = "h-9 rounded-lg border border-linea dark:border-linea-dark bg-card dark:bg-card-dark px-2.5 text-[13px] text-titulo dark:text-titulo-dark";

  return (
    <div className="min-h-screen bg-surface dark:bg-surface-dark px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        {/* Encabezado + filtros (en una sola fila) */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-duo-azul text-white">
              <HiChartBar className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-xl font-semibold text-titulo dark:text-titulo-dark sm:text-2xl">Uso de la app</h1>
              <p className={`text-[13px] ${SUAVE}`}>Qué secciones usan más los chicos y cuánto tiempo (solo el tiempo activo).</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Segmentos opciones={PERIODOS} valor={dias} onChange={setDias} />
            <select aria-label="Oficina" value={oficina} onChange={(e) => setOficina(e.target.value)} className={select}>
              <option value="">Todas las oficinas</option>
              {(datos?.filtros?.oficinas || []).map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
            </select>
            <select aria-label="Persona" value={usuario} onChange={(e) => setUsuario(e.target.value)} className={select}>
              <option value="">Todas las personas</option>
              {(datos?.filtros?.personas || []).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
            <label className={`flex h-9 items-center gap-1.5 rounded-lg border border-linea dark:border-linea-dark bg-card dark:bg-card-dark px-2.5 text-[13px] ${SUAVE}`}>
              <input type="checkbox" checked={conAdmin} onChange={(e) => setConAdmin(e.target.checked)} className="h-4 w-4" />
              Incluirme
            </label>
            <button type="button" onClick={cargar} aria-label="Actualizar" title="Actualizar"
              className={`flex h-9 w-9 items-center justify-center rounded-lg border border-linea dark:border-linea-dark bg-card dark:bg-card-dark ${SUAVE} hover:text-titulo dark:hover:text-titulo-dark`}>
              <HiRefresh className={`h-4 w-4 ${cargando ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {error && <p className="rounded-lg bg-duo-rojo-soft dark:bg-[var(--color-duo-rojo-soft-dark)] px-3 py-2 text-[13px] font-medium text-duo-rojo">{error}</p>}

        {!datos && cargando && <p className={`py-10 text-center text-[14px] ${SUAVE}`}>Cargando…</p>}

        {vacio && (
          <div className={`${CAJA} px-5 py-10 text-center`}>
            <p className="text-[15px] font-semibold text-titulo dark:text-titulo-dark">Todavía no hay datos de este período</p>
            <p className={`mt-1 text-[13px] ${SUAVE}`}>
              THAMES empezó a anotar el uso el 02/12/2026. A medida que los chicos usen la app, acá va a aparecer qué secciones usan más.
            </p>
          </div>
        )}

        {datos && !vacio && (
          <>
            {/* ⏱️ Promedio por día + barras de cada día (como el iPhone) */}
            <section className={`${CAJA} p-5`}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-8">
                <div className="lg:w-56">
                  <p className={`text-[12px] font-medium ${SUAVE}`}>{dias === 1 ? "Hoy" : "Promedio por día"}</p>
                  <p className="text-[34px] font-bold leading-tight tabular-nums text-titulo dark:text-titulo-dark">
                    {tiempo((t?.minutos || 0) / (dias === 1 ? 1 : diasConUso))}
                  </p>
                  <p className={`text-[12.5px] ${SUAVE}`}>Total del período: {tiempo(t?.minutos)}</p>
                </div>
                <div className="flex-1">
                  {dias === 1 ? (
                    <Columnas datos={datos.por_hora} alto={110} valorDe={(h) => h.minutos} cadaCuanto={3}
                      etiqueta={(h) => `${h.hora}`} tooltipDe={(h) => `${String(h.hora).padStart(2, "0")}:00 · ${tiempo(h.minutos)}`} />
                  ) : (
                    <Columnas datos={porDia} alto={110} valorDe={(d) => d.minutos} cadaCuanto={dias > 10 ? 5 : 1}
                      etiqueta={(d) => (dias > 10 ? d.fecha.slice(8, 10) : DIAS_CORTOS[new Date(`${d.fecha}T12:00:00`).getDay()])}
                      tooltipDe={(d) => `${d.fecha.slice(8, 10)}/${d.fecha.slice(5, 7)} · ${tiempo(d.minutos)} · ${n(d.visitas)} visitas`} />
                  )}
                </div>
              </div>
            </section>

            {/* Números grandes */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Dato titulo="Visitas a secciones" valor={n(t?.visitas)} />
              <Dato titulo="Personas que la usaron" valor={n(t?.personas)} />
              <Dato titulo="Botones tocados" valor={n(t?.clics)} />
              <Dato titulo="Desde el celu" valor={`${t?.celu_pct || 0} %`} ayuda="del tiempo activo" />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
              {/* 🥇 Lo más usado */}
              <section className={`${CAJA} p-5 lg:col-span-3`}>
                <h2 className={TITULO}>Lo más usado</h2>
                <p className={`mb-1 text-[12.5px] ${SUAVE}`}>Ordenado por tiempo activo.</p>
                <Ranking filas={secciones} max={maxSec} titulo={(s) => s.seccion} valor={(s) => tiempo(s.minutos)}
                  detalle={(s) => `${n(s.visitas)} visitas · ${tiempo(s.min_por_visita)} por visita · ${n(s.personas)} ${s.personas === 1 ? "persona" : "personas"} · ${n(s.clics)} clics`} />
              </section>

              <div className="flex flex-col gap-4 lg:col-span-2">
                {/* 💤 Nadie entra */}
                {datos.sin_uso?.length > 0 && (
                  <section className={`${CAJA} p-5`}>
                    <h2 className={TITULO}>💤 Nadie entró</h2>
                    <p className={`mb-2 text-[12.5px] ${SUAVE}`}>Secciones sin visitas en este período.</p>
                    <div className="flex flex-wrap gap-1.5">
                      {datos.sin_uso.map((s) => (
                        <span key={s} className="rounded-full border border-linea dark:border-linea-dark bg-surface dark:bg-surface-dark px-2.5 py-1 text-[12.5px] font-medium text-titulo dark:text-titulo-dark">{s}</span>
                      ))}
                    </div>
                  </section>
                )}
                {/* 🏢 Por oficina */}
                <section className={`${CAJA} p-5`}>
                  <h2 className={TITULO}>Por oficina</h2>
                  <Ranking filas={oficinas} max={maxOfi} titulo={(o) => o.nombre} valor={(o) => tiempo(o.minutos)}
                    detalle={(o) => `${n(o.visitas)} visitas`} />
                </section>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* 👤 Por persona */}
              <section className={`${CAJA} p-5`}>
                <h2 className={`${TITULO} mb-2`}>Por persona</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className={`text-[11.5px] uppercase tracking-wide ${SUAVE}`}>
                      <tr>
                        <th className="py-1.5 pr-3 font-medium">Persona</th>
                        <th className="py-1.5 pr-3 font-medium">Oficina</th>
                        <th className="py-1.5 pr-3 text-right font-medium">Tiempo</th>
                        <th className="py-1.5 font-medium">Lo que más usa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-linea dark:divide-linea-dark">
                      {(datos.personas || []).map((p) => (
                        <tr key={p.id ?? p.nombre} className="text-titulo dark:text-titulo-dark">
                          <td className="py-2 pr-3 font-semibold">{p.nombre}</td>
                          <td className={`py-2 pr-3 ${SUAVE}`}>{p.oficina}</td>
                          <td className="py-2 pr-3 text-right tabular-nums">{tiempo(p.minutos)}</td>
                          <td className="py-2">{p.seccion_top}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 👆 Botones más tocados */}
              <section className={`${CAJA} p-5`}>
                <h2 className={TITULO}>Botones más tocados</h2>
                <p className={`mb-1 text-[12.5px] ${SUAVE}`}>Qué hacen más seguido en cada sección.</p>
                {botones.length ? (
                  <Ranking filas={botones} max={maxBot} titulo={(b) => `${b.boton}`} valor={(b) => `${n(b.clics)} clics`}
                    detalle={(b) => b.seccion} />
                ) : (
                  <p className={`py-4 text-[13px] ${SUAVE}`}>Todavía no hay clics anotados.</p>
                )}
              </section>
            </div>

            {/* 🕐 Horas del día (si el período es más de un día) */}
            {dias > 1 && (
              <section className={`${CAJA} p-5`}>
                <h2 className={TITULO}>A qué hora la usan</h2>
                <p className={`mb-3 text-[12.5px] ${SUAVE}`}>Tiempo activo de todo el período, por hora del día.</p>
                <Columnas datos={datos.por_hora} alto={90} valorDe={(h) => h.minutos} cadaCuanto={3}
                  etiqueta={(h) => `${h.hora}`} tooltipDe={(h) => `${String(h.hora).padStart(2, "0")}:00 a ${String(h.hora).padStart(2, "0")}:59 · ${tiempo(h.minutos)}`} />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
