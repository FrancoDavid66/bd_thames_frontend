// src/pages/PapelesAutoPage.jsx
//
// 🚗 PAPELES DE CLIENTES · «Su auto al día» (30/12/2026, pedido de Franco) — ruta /papeles-auto.
// Los clientes mandan desde el portal su licencia, VTV, cédula verde y título o 08. La IA ya leyó
// cada foto (vencimiento, patente, titular): la oficina mira que coincida y toca «Aprobar», o
// «Pedir otra foto». Con los 5 papeles al día, la cuota NRE sale $2.000 menos (moto $1.000):
// THAMES ya la sugiere con el descuento al cobrar.
//   · 🟢 «Leído por la IA» → solo mirar que coincida.
//   · 🟠 «Fecha puesta a mano» → el cliente escribió la fecha: mirarla bien en la foto.
// La oficina ve los de sus clientes; el admin, todos (ver clientes/views_auto.py).
import { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { HiRefresh, HiExternalLink } from "react-icons/hi";
import { pedirPapelesAuto, aprobarPapelAuto, rechazarPapelAuto } from "../services/papelesAuto";

const CAJA = "rounded-2xl border border-linea dark:border-linea-dark bg-card dark:bg-card-dark";
const SUAVE = "text-suave dark:text-suave-dark";
const TITULO = "text-titulo dark:text-titulo-dark";

const PESTANAS = [
  { id: "REVISION", txt: "Para revisar" },
  { id: "APROBADO", txt: "Aprobados" },
  { id: "RECHAZADO", txt: "Pedimos otra foto" },
];
const MOTIVOS = ["Se ve borrosa", "Está cortada", "No es el papel que pedimos", "Está vencido", "La patente no coincide"];

const ddmmaaaa = (ymd) => (ymd ? `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}` : "");

function hace(iso) {
  if (!iso) return "";
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 60) return `hace ${Math.max(min, 1)} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ayer" : `hace ${d} días`;
}

function Chapa({ patente }) {
  return (
    <span className="rounded-[5px] border border-linea dark:border-linea-dark border-t-[3px] border-t-blue-700 bg-white px-1.5 py-0.5 text-[11.5px] font-extrabold tracking-[.08em] text-slate-900">
      {patente}
    </span>
  );
}

function Papel({ p, onCambio }) {
  const [vence, setVence] = useState(p.vence || "");
  const [pidiendo, setPidiendo] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const conFecha = p.tipo === "LICENCIA" || p.tipo === "VTV";
  const aMano = p.origen === "MANO";

  const aprobar = async () => {
    if (conFecha && !vence) { toast.error("Poné la fecha de vencimiento."); return; }
    setOcupado(true);
    try {
      await aprobarPapelAuto(p.id, conFecha ? vence : null);
      toast.success("Aprobado: ya figura al día en el portal del cliente.");
      onCambio();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "No se pudo aprobar.");
    } finally {
      setOcupado(false);
    }
  };

  const rechazar = async (motivo) => {
    setOcupado(true);
    try {
      await rechazarPapelAuto(p.id, motivo);
      toast.success("Listo: el cliente ve «Le pedimos otra foto».");
      onCambio();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "No se pudo guardar.");
    } finally {
      setOcupado(false);
      setPidiendo(false);
    }
  };

  return (
    <div className={`${CAJA} p-3.5 flex flex-wrap gap-4 items-center`}>
      <a href={p.url} target="_blank" rel="noreferrer" title="Ver la foto en grande"
         className="relative w-[120px] h-[84px] shrink-0 overflow-hidden rounded-xl border border-linea dark:border-linea-dark bg-slate-100 dark:bg-slate-800">
        {/\.pdf($|\?)/i.test(p.url) ? (
          <span className={`absolute inset-0 flex items-center justify-center text-sm font-bold ${SUAVE}`}>PDF</span>
        ) : (
          <img src={p.url} alt={`Foto de ${p.tipo_nombre}`} className="absolute inset-0 w-full h-full object-cover" />
        )}
        <span className="absolute right-1 bottom-1 rounded-full bg-black/60 p-1 text-white"><HiExternalLink size={12} /></span>
      </a>

      <div className="flex-[999_1_260px] min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-[17px] font-extrabold ${TITULO}`}>{p.cliente}</span>
          {p.patente ? <Chapa patente={p.patente} /> : null}
          <span className={`text-[13px] ${SUAVE}`}>· {p.oficina || "Sin oficina"} · {hace(p.enviado_en)}</span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[15px]">
          <b className={TITULO}>{p.tipo_nombre}</b>
          {p.vence ? <span className={SUAVE}>· Vence el {ddmmaaaa(p.vence)}</span> : null}
          {p.leido?.detalle ? <span className={SUAVE}>· {p.leido.detalle}</span> : null}
          {p.estado === "REVISION" ? (
            <span className={`rounded-full px-2.5 py-0.5 text-[12.5px] font-bold ${aMano ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
              {aMano ? "Fecha puesta a mano: mirá la foto" : "Leído por la IA"}
            </span>
          ) : null}
          {!p.coincide_patente ? (
            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[12.5px] font-bold text-red-700">
              La foto dice {p.leido?.patente}: no coincide
            </span>
          ) : null}
        </div>
        {aMano && p.vence_ia && p.vence_ia !== p.vence ? (
          <div className={`mt-1 text-[13px] ${SUAVE}`}>La IA había leído {ddmmaaaa(p.vence_ia)}.</div>
        ) : null}
        {p.estado === "RECHAZADO" ? <div className={`mt-1 text-[13px] ${SUAVE}`}>Pedimos otra foto: {p.motivo_rechazo}</div> : null}
        {p.estado === "APROBADO" && p.revisado_por ? <div className={`mt-1 text-[13px] ${SUAVE}`}>Aprobó {p.revisado_por} · {hace(p.revisado_en)}</div> : null}
      </div>

      {p.estado === "REVISION" ? (
        pidiendo ? (
          <div className="flex flex-wrap gap-2">
            {MOTIVOS.map((m) => (
              <button key={m} type="button" disabled={ocupado} onClick={() => rechazar(m)}
                      className="h-10 rounded-xl border border-amber-300 bg-amber-50 px-3 text-sm font-bold text-amber-800 hover:bg-amber-100">
                {m}
              </button>
            ))}
            <button type="button" onClick={() => setPidiendo(false)} className={`h-10 px-3 text-sm font-bold ${SUAVE}`}>Cancelar</button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {conFecha ? (
              <label className={`flex flex-col text-[11px] font-bold uppercase tracking-wider ${SUAVE}`}>
                Vence
                <input type="date" value={vence} onChange={(e) => setVence(e.target.value)}
                       className="mt-0.5 h-10 rounded-xl border border-linea dark:border-linea-dark bg-transparent px-2 text-sm normal-case tracking-normal text-titulo dark:text-titulo-dark" />
              </label>
            ) : null}
            <button type="button" disabled={ocupado} onClick={() => setPidiendo(true)}
                    className="h-11 rounded-xl border border-linea dark:border-linea-dark bg-white dark:bg-transparent px-4 text-[15px] font-bold text-titulo dark:text-titulo-dark">
              Pedir otra foto
            </button>
            <button type="button" disabled={ocupado} onClick={aprobar}
                    className="h-11 rounded-xl bg-emerald-700 px-5 text-[15px] font-bold text-white hover:bg-emerald-800 disabled:opacity-60">
              Aprobar
            </button>
          </div>
        )
      ) : null}
    </div>
  );
}

export default function PapelesAutoPage() {
  const [pestana, setPestana] = useState("REVISION");
  const [datos, setDatos] = useState({ papeles: [], pendientes: 0 });
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setDatos(await pedirPapelesAuto(pestana));
    } catch {
      toast.error("No se pudieron traer los papeles.");
    } finally {
      setCargando(false);
    }
  }, [pestana]);

  useEffect(() => { cargar(); }, [cargar]);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-red-700">Su auto al día</div>
          <h1 className={`mt-1 text-2xl font-extrabold ${TITULO}`}>Papeles de clientes</h1>
          <p className={`mt-1 text-sm ${SUAVE}`}>
            Lo que mandan los clientes desde el portal. La IA ya leyó cada foto: mirá que coincida y aprobalo.
            Con los 5 papeles al día, la cuota NRE sale $ 2.000 menos (moto $ 1.000) y THAMES ya la sugiere así al cobrar.
          </p>
        </div>
        <button type="button" onClick={cargar} className={`${CAJA} flex h-10 items-center gap-2 px-3 text-sm font-bold ${TITULO}`}>
          <HiRefresh className={cargando ? "animate-spin" : ""} /> Actualizar
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {PESTANAS.map((t) => (
          <button key={t.id} type="button" onClick={() => setPestana(t.id)}
                  className={`h-10 rounded-full px-4 text-sm font-bold ${pestana === t.id ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : `${CAJA} ${TITULO}`}`}>
            {t.txt}{t.id === "REVISION" && datos.pendientes ? ` (${datos.pendientes})` : ""}
          </button>
        ))}
      </div>

      {!cargando && !datos.papeles.length ? (
        <div className={`${CAJA} p-8 text-center text-sm ${SUAVE}`}>
          {pestana === "REVISION" ? "No hay papeles para revisar. 🎉" : "Todavía no hay ninguno."}
        </div>
      ) : null}

      {datos.papeles.map((p) => <Papel key={p.id} p={p} onCambio={cargar} />)}
    </div>
  );
}
