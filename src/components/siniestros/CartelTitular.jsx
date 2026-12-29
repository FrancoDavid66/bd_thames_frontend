// src/components/siniestros/CartelTitular.jsx
//
// 🚗 CARTELITO «TITULAR DEL AUTO» (Franco 29/12/2026, sobre todo para el abogado)
//   Junta dos datos: ¿el auto está a nombre del cliente? y ¿qué papel tiene?
//     🚗 Titular: Sí · título           (verde)
//     🚗 En trámite · 08 firmado        (azul: lo está pasando a su nombre)
//     ⚠️ Titular: No · 08 en blanco     (rojo)
//     🚗 ¿Titular? · papel ¿?           (amarillo: no se sabe)
//     🚗 Titular: sin dato              (gris: los siniestros viejos)
//   Va en la planilla (al lado del nombre), en el detalle y en la pestaña ⚖️ Reclamo.
//   Tocándolo, el abogado (o el admin) lo corrige: <ModalTitular>. Queda anotado en la bitácora.
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-hot-toast";

import { patchSiniestro } from "../../store/slices/siniestrosSlice";
import { mensajeDe } from "../planilla/planillaUtils";

export const TITULAR_OPCIONES = [
  { key: "SI", label: "Sí" },
  { key: "NO", label: "No" },
  { key: "TRAMITE", label: "En trámite" },
  { key: "NS", label: "No sabe" },
];

export const PAPEL_OPCIONES = [
  { key: "TITULO", label: "Título / cédula" },
  { key: "08_FIRMADO", label: "08 firmado" },
  { key: "08_BLANCO", label: "08 en blanco" },
  { key: "NINGUNO", label: "Ningún papel" },
  { key: "NS", label: "No sabe" },
];

/** Los papeles que tiene sentido elegir: si es titular, el título; si no, los demás. */
export const papelesPara = (titular) =>
  titular === "SI" ? PAPEL_OPCIONES.filter((p) => p.key === "TITULO") : PAPEL_OPCIONES.filter((p) => p.key !== "TITULO");

const PAPEL_CORTO = { TITULO: "título", "08_FIRMADO": "08 firmado", "08_BLANCO": "08 en blanco", NINGUNO: "sin papeles", NS: "papel ¿?" };
const CABEZA = { SI: "Titular: Sí", NO: "Titular: No", TRAMITE: "En trámite", NS: "¿Titular?" };
const TONO = { SI: "verde", NO: "rojo", TRAMITE: "azul", NS: "ambar" };

/** {icono, cabeza, papel, tono, txt}. Ej: ("NO", "08_FIRMADO") → «⚠️ Titular: No · 08 firmado», rojo. */
export function datosTitular(titular, papel) {
  const cabeza = CABEZA[titular] || "Titular: sin dato";
  const p = titular ? PAPEL_CORTO[papel] || "" : "";
  const icono = titular === "NO" ? "⚠️" : "🚗";
  return { icono, cabeza, papel: p, tono: TONO[titular] || "neutro", txt: `${icono} ${cabeza}${p ? ` · ${p}` : ""}` };
}

/** Para las marquitas de la planilla: {txt, tono}. */
export const marcaTitular = (s) => {
  const d = datosTitular(s?.es_titular || "", s?.papel_auto || "");
  return { txt: d.txt, tono: d.tono };
};

const CLASES = {
  verde: "bg-duo-verde-soft dark:bg-[var(--color-duo-verde-soft-dark)] text-duo-verde-sombra dark:text-duo-verde border-duo-verde/30",
  azul: "bg-duo-azul-soft dark:bg-[var(--color-duo-azul-soft-dark)] text-duo-azul dark:text-blue-300 border-duo-azul/30",
  rojo: "bg-duo-rojo-soft dark:bg-[var(--color-duo-rojo-soft-dark)] text-duo-rojo border-duo-rojo/40",
  ambar: "bg-duo-amarillo-soft dark:bg-[var(--color-duo-amarillo-soft-dark)] text-amber-800 dark:text-amber-300 border-duo-amarillo/40",
  neutro: "bg-surface dark:bg-surface-dark text-suave dark:text-suave-dark border-linea dark:border-linea-dark",
};

/** El cartelito. Con `onClick` se puede tocar para cambiarlo (aparece el lápiz). */
export function CartelTitular({ s, onClick, sinPapel = false, className = "" }) {
  const d = datosTitular(s?.es_titular || "", sinPapel ? "" : s?.papel_auto || "");
  const base = `inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12.5px] font-extrabold ${CLASES[d.tono]} ${className}`;
  const contenido = (
    <>
      <span aria-hidden="true">{d.icono}</span>
      <span className="truncate">{d.cabeza}</span>
      {d.papel ? (
        <>
          <span className="opacity-50" aria-hidden="true">·</span>
          <span className="truncate font-semibold">{d.papel}</span>
        </>
      ) : null}
      {onClick ? <span className="ml-0.5 text-[11px] opacity-60" aria-hidden="true">✎</span> : null}
    </>
  );
  if (!onClick) return <span className={base} title="Titular del auto">{contenido}</span>;
  return (
    <button type="button" onClick={onClick} className={`${base} cursor-pointer hover:brightness-95`} title="Tocá para cambiarlo" aria-label={`Titular del auto: ${d.txt}. Cambiar`}>
      {contenido}
    </button>
  );
}

function Opciones({ lista, valor, onElegir, rojo }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {lista.map(({ key, label }) => {
        const on = valor === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={on}
            onClick={() => onElegir(key)}
            className={`min-h-[44px] rounded-lg border-2 px-2 text-sm font-semibold transition-colors ${
              on
                ? key === rojo
                  ? "border-duo-rojo bg-duo-rojo-soft text-duo-rojo dark:bg-[var(--color-duo-rojo-soft-dark)]"
                  : "border-duo-azul bg-duo-azul-soft text-duo-azul dark:bg-[var(--color-duo-azul-soft-dark)]"
                : "border-linea bg-surface text-titulo hover:border-duo-azul dark:border-linea-dark dark:bg-surface-dark dark:text-titulo-dark"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** La hoja para cambiarlo (abogado del caso o admin). Guarda con PATCH {es_titular, papel_auto}. */
export function ModalTitular({ s, onCerrar, onGuardado }) {
  const dispatch = useDispatch();
  const [t, setT] = useState(s?.es_titular || "");
  const [p, setP] = useState(s?.papel_auto || "");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCerrar?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCerrar]);

  const elegirTitular = (k) => {
    setT(k);
    if (k === "SI") setP("TITULO");
    else if (p === "TITULO") setP("");
  };

  const guardar = async () => {
    setGuardando(true);
    try {
      const r = await dispatch(patchSiniestro({ id: s.id, cambios: { es_titular: t, papel_auto: p } })).unwrap();
      toast.success(`Guardado: ${datosTitular(t, p).txt}`);
      onGuardado?.(r);
      onCerrar?.();
    } catch (e) {
      toast.error(mensajeDe({ response: { data: e } }), { duration: 6000 });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-900/50 sm:items-center"
      onClick={(e) => e.target === e.currentTarget && onCerrar?.()}
    >
      <div role="dialog" aria-modal="true" aria-label="Titular del auto" className="flex w-full max-w-md flex-col gap-3 rounded-t-2xl bg-card p-4 dark:bg-card-dark sm:rounded-2xl">
        <h3 className="text-[16px] font-extrabold text-titulo dark:text-titulo-dark">🚗 Titular del auto</h3>
        <p className="text-[13px] text-suave dark:text-suave-dark">¿El auto está a nombre del cliente?</p>
        <Opciones lista={TITULAR_OPCIONES} valor={t} onElegir={elegirTitular} rojo="NO" />
        {t && (
          <>
            <p className="text-[13px] text-suave dark:text-suave-dark">¿Qué papel tiene?</p>
            <Opciones lista={papelesPara(t)} valor={p} onElegir={setP} />
          </>
        )}
        <p className="flex flex-wrap items-center gap-2 text-[12.5px] text-suave dark:text-suave-dark">
          Queda así: <CartelTitular s={{ es_titular: t, papel_auto: p }} />
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={onCerrar} className="min-h-[44px] flex-1 rounded-lg border border-linea bg-card font-bold text-titulo dark:border-linea-dark dark:bg-card-dark dark:text-titulo-dark">
            Cancelar
          </button>
          <button type="button" onClick={guardar} disabled={guardando} className="min-h-[44px] flex-1 rounded-lg bg-duo-verde font-extrabold text-white disabled:opacity-60">
            {guardando ? "Guardando…" : "Guardar"}
          </button>
        </div>
        <p className="text-[12px] text-suave dark:text-suave-dark">Queda anotado en la bitácora del siniestro.</p>
      </div>
    </div>
  );
}
