// src/components/siniestros/SiniestrosWizard.jsx
//
// 🧙 Wizard paso a paso para cargar un siniestro.
// Guía al usuario: Póliza → Tipo → Fecha → Relato → Fotos → Tercero.
// Las fotos se cargan en modo BORRADOR (memoria) y se suben al crear
// el siniestro: onSubmit(payload, draftFotos).
//
// 📱 RESPONSIVE:
//   - La hoja se limita a max-h-[92vh] y es columna flex: header (progreso) y
//     footer (botones) FIJOS, el contenido del paso SCROLLEA en el medio. Así
//     nada se corta ni desborda en celulares bajitos.
//   - Header de pasos: en mobile muestra solo los 6 puntitos + la etiqueta del
//     PASO ACTIVO (las 6 etiquetas de texto se ven recién desde sm:, donde entran).
//
// 🐛 FIX (fotos que se perdían):
//   - Mientras una foto está subiendo, "Volver / Siguiente / Guardar" quedan
//     en pausa ("Subiendo fotos…"). Antes se podía guardar con la foto a medio
//     subir y el siniestro quedaba SIN esa foto.
//   - Al EDITAR, el paso Fotos ahora guarda las fotos directo en el siniestro.
//     Antes quedaban como "borrador" y al guardar se descartaban sin avisar.
//   - Los errores se muestran en criollo ("Modelo del vehículo: …" en vez de
//     "modelo_auto: …") y si se venció la sesión lo dice claro.
//
// 🏢 14/10 (Franco: "que todas las oficinas puedan cargar denuncias de cualquier
//    oficina"): el buscador usa /siniestros/buscar-poliza/ → trae pólizas de TODAS las
//    oficinas (antes cada oficina veía solo las suyas). Cada resultado dice de qué
//    oficina es. El siniestro lo ven la oficina de la póliza y la que lo cargó.
//
// ⚖️ 15/10 (Franco): en el paso «Tipo», si es un CHOQUE se elige también
//    «¿Qué se reclama?»: Daños · Lesiones · Daños y lesiones (obligatorio para
//    seguir). Sale en el título del siniestro, como la carátula de un expediente:
//    "Gomez C/ Rivadavia Seguros (daños y lesiones)". En robo/incendio/otro no se pide.
import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  HiX, HiArrowRight, HiArrowLeft, HiSearch, HiCheck,
  HiTruck, HiShieldExclamation, HiLockClosed, HiFire,
  HiDotsHorizontal, HiCalendar, HiDocumentText, HiUser,
  HiCheckCircle, HiPhotograph, HiOfficeBuilding,
} from "react-icons/hi";
import api from "../../services/api";
import dayjs from "dayjs";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

import SiniestroFotosPanel from "./SiniestroFotosPanel";
import { CartelTitular, TITULAR_OPCIONES, papelesPara } from "./CartelTitular";

/* ── Tipos de siniestro (tono por tipo) ── */
const TIPOS = [
  { key: "CHOCO",    Icon: HiTruck,             label: "Chocó",        desc: "El asegurado causó el choque", tono: "amarillo" },
  { key: "CHOCARON", Icon: HiShieldExclamation, label: "Fue chocado",  desc: "Un tercero lo impactó",        tono: "azul"     },
  { key: "ROBO",     Icon: HiLockClosed,        label: "Robo / Hurto", desc: "Sustracción total o parcial",  tono: "rojo"     },
  { key: "INCENDIO", Icon: HiFire,              label: "Incendio",     desc: "Daños por fuego o explosión",  tono: "rojo"     },
  { key: "OTRO",     Icon: HiDotsHorizontal,    label: "Otro",         desc: "Granizo, vandalismo, etc.",    tono: "violeta"  },
];

/* ── ⚖️ Qué se reclama (solo en choques) ── */
const QUE_RECLAMA = [
  { key: "DANOS",          label: "Daños" },
  { key: "LESIONES",       label: "Lesiones" },
  { key: "DANOS_LESIONES", label: "Daños y lesiones" },
];
const esChoque = (resp) => resp === "CHOCO" || resp === "CHOCARON";

/* ── 🚗 23/12/2026: ¿el cliente es el TITULAR del auto? (define a quién le pagan y si hace falta un 08).
      Si NO es el titular, el abogado no pide la mediación de una: Franco lo llama primero. ── */
// 🆕 29/12/2026: + «En trámite» y el papel del auto (ver CartelTitular.jsx: el cartelito del abogado).
const ES_TITULAR = TITULAR_OPCIONES;

// tono → clases (activo / inactivo)
const TIPO_CLASES = {
  amarillo: { on: "bg-duo-amarillo-soft dark:bg-[var(--color-duo-amarillo-soft-dark)] border-duo-amarillo", icon: "text-duo-amarillo-sombra dark:text-duo-amarillo" },
  azul:     { on: "bg-duo-azul-soft dark:bg-[var(--color-duo-azul-soft-dark)] border-duo-azul",             icon: "text-duo-azul" },
  rojo:     { on: "bg-duo-rojo-soft dark:bg-[var(--color-duo-rojo-soft-dark)] border-duo-rojo",             icon: "text-duo-rojo" },
  violeta:  { on: "bg-duo-violeta-soft dark:bg-[var(--color-duo-violeta-soft-dark)] border-duo-violeta",    icon: "text-duo-violeta" },
};

const STEPS = [
  { id: 1, label: "Póliza"  },
  { id: 2, label: "Tipo"    },
  { id: 3, label: "Fecha"   },
  { id: 4, label: "Relato"  },
  { id: 5, label: "Fotos"   },
  { id: 6, label: "Tercero" },
];

const EMPTY = {
  cliente: "", poliza: "", estado: "SIN_CONTACTAR", fecha_siniestro: "",
  nro_reclamo_cia: "", responsabilidad: "CHOCO", que_reclama: "", es_titular: "", papel_auto: "",
  marca_auto: "", modelo_auto: "", ano_auto: "", patente: "",
  descripcion: "", tercero_nombre: "", tercero_telefono: "",
  tercero_patente: "", tercero_compania: "", tercero_poliza: "",
  _clienteNombre: "", _clienteDni: "", _companiaNombre: "", _oficinaNombre: "",
};

/* Nombre "en criollo" de cada campo, para los carteles de error */
const NOMBRE_CAMPO = {
  cliente: "Cliente", poliza: "Póliza", estado: "Estado",
  responsabilidad: "Tipo de siniestro", que_reclama: "Qué se reclama", es_titular: "¿Es el titular del auto?",
  fecha_siniestro: "Fecha",
  nro_reclamo_cia: "N° de reclamo", descripcion: "Relato",
  marca_auto: "Marca del vehículo", modelo_auto: "Modelo del vehículo",
  ano_auto: "Año del vehículo", patente: "Patente",
  tercero_nombre: "Nombre del tercero", tercero_telefono: "Teléfono del tercero",
  tercero_patente: "Patente del tercero", tercero_compania: "Compañía del tercero",
  tercero_poliza: "Póliza del tercero",
};

/* Helpers para leer cliente (puede venir como objeto, número o null) */
function getClienteId(cliField) {
  if (!cliField) return null;
  if (typeof cliField === "number") return cliField;
  if (typeof cliField === "object") return cliField.id ?? null;
  return null;
}
function clienteTieneNombre(cliField) {
  if (!cliField || typeof cliField !== "object") return false;
  return !!(cliField.nombre && cliField.apellido);
}

/* ─────────────────────────────────────────
   Buscador de póliza (autocomplete)
───────────────────────────────────────── */
function SearchPoliza({ value, displayValue, onSelect, oficinaSel = "" }) {
  const [q, setQ] = useState(displayValue || "");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const ref = useRef(null);

  useEffect(() => { setQ(displayValue || ""); }, [displayValue]);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const search = useCallback(async (text) => {
    if (!text.trim() || text.length < 2) { setResults([]); setOpen(false); return; }
    setLoading(true);
    try {
      // 🏢 Todas las oficinas (el admin puede filtrar por una con los chips).
      const { data: polData } = await api.get(
        `siniestros/buscar-poliza/?q=${encodeURIComponent(text)}${oficinaSel ? `&oficina=${oficinaSel}` : ""}`
      );
      const polizas = polData.results || polData || [];

      // Hidratar cliente si no viene con nombre
      const hydrated = await Promise.all(
        polizas.map(async (p) => {
          if (clienteTieneNombre(p.cliente)) return p;
          const cliId = getClienteId(p.cliente);
          if (!cliId) return p;
          try {
            const { data: cliData } = await api.get(`clientes/${cliId}/`);
            return { ...p, cliente: cliData };
          } catch {
            return p;
          }
        })
      );

      setResults(hydrated);
      setOpen(hydrated.length > 0);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [oficinaSel]);

  const handleChange = (e) => {
    const v = e.target.value;
    setQ(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => search(v), 350);
  };

  const handleSelect = (p) => {
    onSelect(p);
    setQ([p.patente, p.numero_poliza ? `N°${p.numero_poliza}` : null].filter(Boolean).join(" · "));
    setOpen(false);
    setResults([]);
  };

  return (
    <div ref={ref} className="relative w-full">
      <div className="relative">
        <HiSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-suave dark:text-suave-dark" />
        <input
          value={q}
          onChange={handleChange}
          autoFocus
          placeholder="Buscá por patente, nombre o N° de póliza..."
          autoComplete="off"
          className="w-full h-14 pl-12 pr-12 rounded-xl border-2 border-linea dark:border-linea-dark bg-surface dark:bg-surface-dark text-[15px] text-titulo dark:text-titulo-dark placeholder:text-suave dark:placeholder:text-suave-dark outline-none focus:border-duo-azul transition-colors"
        />
        {loading && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 border-2 border-duo-azul border-t-transparent rounded-full animate-spin" />
        )}
        {!loading && value && (
          <HiCheck className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-duo-verde" />
        )}
      </div>

      <AnimatePresence>
        {open && results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute z-50 top-full mt-2 w-full bg-card dark:bg-card-dark border border-linea dark:border-linea-dark rounded-xl shadow-xl overflow-hidden max-h-60 overflow-y-auto"
          >
            {results.map((p) => {
              const cli = p.cliente && typeof p.cliente === "object" ? p.cliente : null;
              const nombreCliente = [cli?.apellido || "", cli?.nombre || ""].filter(Boolean).join(", ") || "Sin nombre";
              const dni = cli?.dni_cuit_cuil || cli?.dni || "";
              const vehiculo = [p.marca, p.modelo].filter(Boolean).join(" ");
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelect(p)}
                  className="w-full text-left px-5 py-4 hover:bg-surface dark:hover:bg-surface-dark transition-colors border-b border-linea dark:border-linea-dark last:border-0"
                >
                  <p className="font-semibold text-titulo dark:text-titulo-dark text-sm">
                    {[p.patente, p.numero_poliza ? `N°${p.numero_poliza}` : null, p.compania_nombre].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-xs text-duo-azul mt-1 flex items-center gap-2 flex-wrap">
                    <span>{nombreCliente}</span>
                    {dni && <span className="text-suave dark:text-suave-dark">· DNI {dni}</span>}
                  </p>
                  <p className="text-xs text-suave dark:text-suave-dark mt-0.5 flex items-center gap-2 flex-wrap">
                    {vehiculo && <span>{vehiculo}</span>}
                    {p.oficina_nombre && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-duo-azul-soft dark:bg-[var(--color-duo-azul-soft-dark)] px-1.5 py-0.5 text-[11px] font-medium text-duo-azul">
                        <HiOfficeBuilding className="w-3 h-3" /> {p.oficina_nombre}
                      </span>
                    )}
                  </p>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Etiqueta chiquita reutilizable */
function MiniLabel({ children }) {
  return (
    <label className="block text-[11px] text-suave dark:text-suave-dark mb-1.5">
      {children}
    </label>
  );
}

/* ─────────────────────────────────────────
   Componente principal: SiniestrosWizard
───────────────────────────────────────── */
export default function SiniestrosWizard({ isOpen, onClose, onSubmit, initialData, isAdmin: isAdminProp }) {
  // 🚀 SEGURIDAD MULTI-TENANT: si el padre no pasa isAdmin, lo derivamos del perfil.
  const { user } = useAuth();
  const isAdmin = typeof isAdminProp === "boolean"
    ? isAdminProp
    : (user?.perfil?.rol === "ADMIN" || user?.rol === "ADMIN" || !!user?.is_superuser);

  const oficinaPropiaId =
    user?.perfil?.oficina?.id ??
    user?.perfil?.oficina_id ??
    (typeof user?.perfil?.oficina === "number" ? user.perfil.oficina : null);

  const oficinaPropiaNombre =
    user?.perfil?.oficina?.nombre ??
    user?.perfil?.oficina_nombre ?? "";

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [form, setForm] = useState(EMPTY);
  const [polizaDisplay, setPolizaDisplay] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [skipTercero, setSkipTercero] = useState(false);
  const [oficinas, setOficinas] = useState([]);
  const [oficinaSel, setOficinaSel] = useState("");   // solo admin
  const [draftFotos, setDraftFotos] = useState([]);   // 📸 fotos en memoria
  const [fotosSubiendo, setFotosSubiendo] = useState(false); // 📸 hay una foto subiendo ahora

  // Cargar oficinas para el admin
  useEffect(() => {
    if (!isAdmin) return;
    api.get("usuarios/oficinas/")
      .then(({ data }) => setOficinas(Array.isArray(data) ? data : (data.results || [])))
      .catch(() => setOficinas([]));
  }, [isAdmin]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setForm({
        ...EMPTY,
        ...initialData,
        fecha_siniestro: initialData.fecha_siniestro?.substring(0, 10) || "",
        _clienteNombre: initialData.cliente_label || "",
        _clienteDni: "",
      });
      setPolizaDisplay(initialData.poliza_label || "");
    } else {
      setForm(EMPTY);
      setPolizaDisplay("");
    }
    setStep(1);
    setSkipTercero(false);
    setOficinaSel("");
    setDraftFotos([]);
    setFotosSubiendo(false);
  }, [isOpen, initialData]);

  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const goNext = () => { setDirection(1);  setStep((s) => s + 1); };
  const goBack = () => { setDirection(-1); setStep((s) => s - 1); };

  const canNext = () => {
    if (step === 1) return !!form.poliza;
    // ⚖️ En un choque también hay que elegir qué se reclama.
    // 🚗 Y en uno nuevo, si es el titular del auto (los viejos se pueden dejar sin dato).
    if (step === 2)
      return (
        !!form.responsabilidad &&
        (!esChoque(form.responsabilidad) || !!form.que_reclama) &&
        (!!initialData || !!form.es_titular)
      );
    if (step === 3) return !!form.fecha_siniestro;
    if (step === 4) return form.descripcion.trim().length >= 10;
    return true; // paso 5 (fotos) y 6 (tercero) son opcionales
  };

  /* Cuando el usuario selecciona una póliza del buscador */
  const onPolizaSelect = async (p) => {
    const cli = p.cliente && typeof p.cliente === "object" ? p.cliente : null;
    const cliId = cli?.id || (typeof p.cliente === "number" ? p.cliente : null);

    set("poliza", p.id);
    set("marca_auto", p.marca || "");
    set("modelo_auto", p.modelo || "");
    set("patente", p.patente || "");
    set("ano_auto", p.anio != null ? Number(p.anio) : "");
    set("_companiaNombre", p.compania_nombre || p.compania || "");
    set("_oficinaNombre", p.oficina_nombre || "");

    if (cli?.nombre && cli?.apellido) {
      set("cliente", cli.id);
      set("_clienteNombre", [cli.apellido, cli.nombre].filter(Boolean).join(", "));
      set("_clienteDni", cli.dni_cuit_cuil || cli.dni || "");
    } else if (cliId) {
      set("cliente", cliId);
      try {
        const { data: cliData } = await api.get(`clientes/${cliId}/`);
        set("_clienteNombre", [cliData.apellido, cliData.nombre].filter(Boolean).join(", "));
        set("_clienteDni", cliData.dni_cuit_cuil || cliData.dni || "");
        set("cliente", cliData.id);
      } catch (e) {
        console.error("Error fetching cliente:", e);
      }
    }

    setPolizaDisplay([p.patente, p.numero_poliza ? `N°${p.numero_poliza}` : null].filter(Boolean).join(" · "));
  };

  const handleSubmit = async () => {
    if (submitting || fotosSubiendo) return;
    setSubmitting(true);
    try {
      // 🛡️ Payload con whitelist campo por campo (nada vacío/NaN llega al back).
      const payload = {};

      if (form.cliente) payload.cliente = Number(form.cliente);
      if (form.poliza)  payload.poliza  = Number(form.poliza);
      payload.estado          = form.estado || "SIN_CONTACTAR"; // 🆕 11/12: lo nuevo nace «Nuevo · sin contactar»
      payload.responsabilidad = form.responsabilidad || "CHOCO";
      // ⚖️ Qué se reclama: solo en choques (en robo/incendio/otro va vacío).
      payload.que_reclama     = esChoque(payload.responsabilidad) ? (form.que_reclama || "") : "";
      payload.descripcion     = String(form.descripcion || "").trim();
      // 🚗 ¿Es el titular del auto? SI · NO · TRAMITE · NS · "" (sin dato, solo en los viejos) + 📄 el papel (29/12).
      payload.es_titular      = form.es_titular || "";
      payload.papel_auto      = form.es_titular ? form.papel_auto || "" : "";

      const anoNum = Number(form.ano_auto);
      if (Number.isFinite(anoNum) && anoNum > 1900 && anoNum < 2100) payload.ano_auto = anoNum;

      const marca = String(form.marca_auto || "").trim();
      if (marca) payload.marca_auto = marca;
      const modelo = String(form.modelo_auto || "").trim();
      if (modelo) payload.modelo_auto = modelo;
      const patente = String(form.patente || "").toUpperCase().replace(/\s+/g, "");
      if (patente) payload.patente = patente;

      if (form.fecha_siniestro) payload.fecha_siniestro = form.fecha_siniestro;
      const nroReclamo = String(form.nro_reclamo_cia || "").trim();
      if (nroReclamo) payload.nro_reclamo_cia = nroReclamo;

      if (skipTercero) {
        payload.tercero_nombre = ""; payload.tercero_telefono = ""; payload.tercero_patente = "";
        payload.tercero_compania = ""; payload.tercero_poliza = "";
      } else {
        payload.tercero_nombre   = String(form.tercero_nombre   || "").trim();
        payload.tercero_telefono = String(form.tercero_telefono || "").trim();
        payload.tercero_patente  = String(form.tercero_patente  || "").toUpperCase().replace(/\s+/g, "");
        payload.tercero_compania = String(form.tercero_compania || "").trim();
        payload.tercero_poliza   = String(form.tercero_poliza   || "").trim();
      }

      // 🚀 Multi-tenant: admin manda oficina solo si eligió una; empleado manda la suya.
      if (isAdmin) {
        if (oficinaSel) payload.oficina = Number(oficinaSel);
      } else if (oficinaPropiaId) {
        payload.oficina = Number(oficinaPropiaId);
      }

      // 📸 Las fotos borrador se suben en el padre después de crear el siniestro.
      await onSubmit(payload, draftFotos);
      onClose();
    } catch (err) {
      const detalle =
        err?.response?.data ||
        (err && typeof err === "object" && !err.message ? err : null) ||
        err?.payload ||
        err?.message;

      if (detalle && typeof detalle === "object") {
        const entries = Object.entries(detalle).filter(
          ([k]) => k !== "detail" && k !== "code" && k !== "messages"
        );
        if (detalle.code === "token_not_valid") {
          // Sesión vencida (antes salía "code: token_not_valid").
          toast.error("Se venció tu sesión. Volvé a iniciar sesión y cargalo de nuevo.", { duration: 7000 });
        } else if (entries.length > 0) {
          const [campo, msg] = entries[0];
          const txt = Array.isArray(msg) ? msg[0] : String(msg);
          const nombre = NOMBRE_CAMPO[campo];
          toast.error(campo === "non_field_errors" ? String(txt) : `${nombre || campo}: ${txt}`, { duration: 6000 });
        } else if (detalle.detail) {
          toast.error(String(detalle.detail));
        } else {
          toast.error("Error al guardar el siniestro");
        }
      } else if (typeof detalle === "string") {
        toast.error(detalle);
      } else {
        toast.error("Error al guardar el siniestro");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const slideVariants = {
    enter:  (d) => ({ x: d > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit:   (d) => ({ x: d > 0 ? -60 : 60, opacity: 0 }),
  };

  if (!isOpen) return null;

  const esUltimo = step === STEPS.length;
  const progress = ((step - 1) / (STEPS.length - 1)) * 100;

  return (
    <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 20 }}
        className="w-full max-w-lg max-h-[92vh] flex flex-col bg-card dark:bg-card-dark border border-linea dark:border-linea-dark rounded-t-2xl sm:rounded-2xl shadow-xl"
      >
        {/* ── Header: progreso (fijo) ── */}
        <div className="shrink-0 px-5 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-linea dark:border-linea-dark">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-suave dark:text-suave-dark">
              {initialData ? "Editar siniestro" : "Nuevo siniestro"} — paso {step} de {STEPS.length}
            </p>
            <button
              onClick={onClose}
              aria-label="Cerrar"
              className="shrink-0 inline-flex items-center justify-center h-11 w-11 rounded-lg bg-surface dark:bg-surface-dark hover:brightness-95 text-suave dark:text-suave-dark transition-colors"
            >
              <HiX className="w-4 h-4" />
            </button>
          </div>

          <div className="h-2 bg-surface dark:bg-surface-dark rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-duo-azul rounded-full"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </div>

          {/* 📱 En mobile: solo puntitos + etiqueta del paso activo. En sm+: las 6 etiquetas. */}
          <div className="flex items-center justify-center sm:justify-between gap-1.5 sm:gap-0 mt-3">
            {STEPS.map(({ id, label }) => (
              <div key={id} className="flex flex-col items-center gap-1">
                <div className={`h-2 w-2 rounded-full transition-colors ${
                  id < step ? "bg-duo-azul" :
                  id === step ? "bg-duo-azul ring-2 ring-duo-azul/40" :
                  "bg-linea dark:bg-linea-dark"
                }`} />
                <span className={`hidden sm:block text-[10px] ${id === step ? "text-duo-azul font-medium" : "text-suave dark:text-suave-dark"}`}>
                  {label}
                </span>
              </div>
            ))}
            {/* Etiqueta del paso activo (solo mobile) */}
            <span className="sm:hidden ml-2 text-xs font-medium text-duo-azul">
              {STEPS[step - 1]?.label}
            </span>
          </div>
        </div>

        {/* ── Contenido animado (scrollea) ── */}
        <div className="relative min-h-0 flex-1 overflow-y-auto">
          <AnimatePresence custom={direction} mode="wait">
            <motion.div
              key={step}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="p-6 flex flex-col gap-5"
            >

              {/* ══ PASO 1: Póliza ══ */}
              {step === 1 && (
                <>
                  <div className="text-center mb-2">
                    <div className="h-14 w-14 rounded-xl bg-duo-azul-soft dark:bg-[var(--color-duo-azul-soft-dark)] flex items-center justify-center mx-auto mb-3">
                      <HiUser className="w-7 h-7 text-duo-azul" />
                    </div>
                    <h2 className="text-xl font-semibold text-titulo dark:text-titulo-dark">¿De qué póliza es el siniestro?</h2>
                    <p className="text-sm text-suave dark:text-suave-dark mt-1">Buscá por patente, cliente o número de póliza</p>
                  </div>

                  {/* 🚀 Multi-tenant: admin ve chips de oficina; empleado ve badge fijo */}
                  {isAdmin && oficinas.length > 0 ? (
                    <div>
                      <MiniLabel>Oficina</MiniLabel>
                      <div className="flex gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => { setOficinaSel(""); setPolizaDisplay(""); set("poliza", ""); }}
                          className={`h-9 px-4 rounded-lg border text-xs font-medium transition-colors ${
                            !oficinaSel
                              ? "bg-duo-azul border-duo-azul text-white"
                              : "bg-surface dark:bg-surface-dark border-linea dark:border-linea-dark text-suave dark:text-suave-dark hover:border-duo-azul"
                          }`}
                        >
                          Todas
                        </button>
                        {oficinas.map((o) => (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => { setOficinaSel(String(o.id)); setPolizaDisplay(""); set("poliza", ""); }}
                            className={`h-9 px-4 rounded-lg border text-xs font-medium transition-colors ${
                              oficinaSel === String(o.id)
                                ? "bg-duo-azul border-duo-azul text-white"
                                : "bg-surface dark:bg-surface-dark border-linea dark:border-linea-dark text-suave dark:text-suave-dark hover:border-duo-azul"
                            }`}
                          >
                            {o.nombre}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-duo-azul-soft dark:bg-[var(--color-duo-azul-soft-dark)]">
                      <HiOfficeBuilding className="w-4 h-4 text-duo-azul shrink-0 mt-0.5" />
                      <span className="text-[13px] text-duo-azul">
                        Buscá en <b className="font-semibold">todas las oficinas</b>.
                        {oficinaPropiaNombre ? <> Queda cargado desde {oficinaPropiaNombre}.</> : null}
                      </span>
                    </div>
                  )}

                  <SearchPoliza value={form.poliza} displayValue={polizaDisplay} onSelect={onPolizaSelect} oficinaSel={oficinaSel} />

                  {/* Card de confirmación */}
                  {form.poliza && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-xl border border-duo-verde/40 bg-duo-verde-soft dark:bg-[var(--color-duo-verde-soft-dark)] overflow-hidden"
                    >
                      <div className="flex items-center gap-3 px-4 py-3 border-b border-duo-verde/25">
                        <HiCheckCircle className="w-5 h-5 text-duo-verde shrink-0" />
                        <p className="text-sm font-medium text-duo-verde-sombra dark:text-duo-verde">Póliza seleccionada</p>
                      </div>
                      <div className="px-4 py-4 space-y-3">
                        <div>
                          <MiniLabel>Asegurado</MiniLabel>
                          <p className="text-base font-semibold text-titulo dark:text-titulo-dark">{form._clienteNombre || "Sin nombre"}</p>
                          {form._clienteDni && <p className="text-xs text-suave dark:text-suave-dark mt-0.5">DNI / CUIT: {form._clienteDni}</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <MiniLabel>Póliza</MiniLabel>
                            <p className="text-sm font-medium text-duo-azul font-mono">{polizaDisplay}</p>
                          </div>
                          {form._companiaNombre && (
                            <div>
                              <MiniLabel>Compañía</MiniLabel>
                              <p className="text-sm text-titulo dark:text-titulo-dark">{form._companiaNombre}</p>
                            </div>
                          )}
                        </div>
                        {form._oficinaNombre && (
                          <div className="flex items-center gap-2 px-3 py-2 bg-duo-azul-soft dark:bg-[var(--color-duo-azul-soft-dark)] rounded-lg">
                            <span className="text-[11px] text-duo-azul">Oficina</span>
                            <span className="text-sm font-medium text-duo-azul">{form._oficinaNombre}</span>
                          </div>
                        )}
                        {(form.marca_auto || form.modelo_auto || form.patente) && (
                          <div>
                            <MiniLabel>Vehículo</MiniLabel>
                            <p className="text-sm text-titulo dark:text-titulo-dark">
                              {[form.marca_auto, form.modelo_auto].filter(Boolean).join(" ")}
                              {form.patente && (
                                <span className="ml-2 font-mono text-xs bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark px-2 py-0.5 rounded-md uppercase">
                                  {form.patente}
                                </span>
                              )}
                            </p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </>
              )}

              {/* ══ PASO 2: Tipo ══ */}
              {step === 2 && (
                <>
                  <div className="text-center mb-2">
                    <div className="h-14 w-14 rounded-xl bg-duo-rojo-soft dark:bg-[var(--color-duo-rojo-soft-dark)] flex items-center justify-center mx-auto mb-3">
                      <HiTruck className="w-7 h-7 text-duo-rojo" />
                    </div>
                    <h2 className="text-xl font-semibold text-titulo dark:text-titulo-dark">¿Qué tipo de siniestro es?</h2>
                    <p className="text-sm text-suave dark:text-suave-dark mt-1">Elegí la opción que mejor describe lo que pasó</p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {TIPOS.map(({ key, Icon, label, desc, tono }) => {
                      const active = form.responsabilidad === key;
                      const cl = TIPO_CLASES[tono] || TIPO_CLASES.azul;
                      return (
                        <motion.button
                          key={key}
                          type="button"
                          onClick={() => set("responsabilidad", key)}
                          whileTap={{ scale: 0.98 }}
                          className={`flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                            active ? cl.on : "bg-surface dark:bg-surface-dark border-linea dark:border-linea-dark hover:border-duo-azul"
                          }`}
                        >
                          <div className="h-11 w-11 rounded-lg bg-card dark:bg-card-dark flex items-center justify-center shrink-0">
                            <Icon className={`w-5 h-5 ${cl.icon}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm text-titulo dark:text-titulo-dark">{label}</p>
                            <p className="text-xs mt-0.5 text-suave dark:text-suave-dark">{desc}</p>
                          </div>
                          {active && (
                            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="h-6 w-6 rounded-full bg-duo-verde flex items-center justify-center shrink-0">
                              <HiCheck className="w-3.5 h-3.5 text-white" />
                            </motion.div>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* ⚖️ Qué se reclama (solo choques): sale en el título del siniestro */}
                  {esChoque(form.responsabilidad) && (
                    <div className="mt-2">
                      <p className="text-sm font-semibold text-titulo dark:text-titulo-dark mb-2">¿Qué se reclama?</p>
                      <div className="grid grid-cols-3 gap-2">
                        {QUE_RECLAMA.map(({ key, label }) => {
                          const active = form.que_reclama === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              aria-pressed={active}
                              onClick={() => set("que_reclama", key)}
                              className={`min-h-[44px] rounded-lg border-2 px-2 text-sm font-semibold transition-colors ${
                                active
                                  ? "bg-duo-azul-soft dark:bg-[var(--color-duo-azul-soft-dark)] border-duo-azul text-duo-azul"
                                  : "bg-surface dark:bg-surface-dark border-linea dark:border-linea-dark text-titulo dark:text-titulo-dark hover:border-duo-azul"
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                      {!form.que_reclama && (
                        <p className="text-xs mt-2 text-suave dark:text-suave-dark">Elegí una para seguir.</p>
                      )}
                    </div>
                  )}

                  {/* 🚗 ¿El cliente es el titular del auto? (para saber a quién le pagan y si hace falta un 08) */}
                  <div className="mt-2">
                    <p className="text-sm font-semibold text-titulo dark:text-titulo-dark">¿El cliente es el titular del auto?</p>
                    <p className="text-xs text-suave dark:text-suave-dark mb-2">El auto está a su nombre (título / cédula verde).</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="¿El cliente es el titular del auto?">
                      {ES_TITULAR.map(({ key, label }) => {
                        const active = form.es_titular === key;
                        const alerta = key === "NO";
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              set("es_titular", key);
                              // Sí → el papel es el título; si deja de ser «Sí», el título no va.
                              if (key === "SI") set("papel_auto", "TITULO");
                              else if (form.papel_auto === "TITULO") set("papel_auto", "");
                            }}
                            className={`min-h-[44px] rounded-lg border-2 px-2 text-sm font-semibold transition-colors ${
                              active
                                ? alerta
                                  ? "bg-duo-rojo-soft dark:bg-[var(--color-duo-rojo-soft-dark)] border-duo-rojo text-duo-rojo"
                                  : "bg-duo-azul-soft dark:bg-[var(--color-duo-azul-soft-dark)] border-duo-azul text-duo-azul"
                                : "bg-surface dark:bg-surface-dark border-linea dark:border-linea-dark text-titulo dark:text-titulo-dark hover:border-duo-azul"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    {/* 📄 29/12: ¿qué papel tiene? (solo si no es «Sí»; no es obligatorio) */}
                    {form.es_titular && form.es_titular !== "SI" && (
                      <div className="mt-3">
                        <p className="text-sm font-semibold text-titulo dark:text-titulo-dark">¿Qué papel tiene del auto?</p>
                        <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="¿Qué papel tiene del auto?">
                          {papelesPara(form.es_titular).map(({ key, label }) => {
                            const active = form.papel_auto === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                aria-pressed={active}
                                onClick={() => set("papel_auto", key)}
                                className={`min-h-[44px] rounded-lg border-2 px-2 text-sm font-semibold transition-colors ${
                                  active
                                    ? "bg-duo-azul-soft dark:bg-[var(--color-duo-azul-soft-dark)] border-duo-azul text-duo-azul"
                                    : "bg-surface dark:bg-surface-dark border-linea dark:border-linea-dark text-titulo dark:text-titulo-dark hover:border-duo-azul"
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {form.es_titular && (
                      <p className="text-xs mt-2 flex flex-wrap items-center gap-1.5 text-suave dark:text-suave-dark">
                        Le va a salir al abogado: <CartelTitular s={form} />
                      </p>
                    )}
                    {!form.es_titular && !initialData && (
                      <p className="text-xs mt-2 text-suave dark:text-suave-dark">Elegí una para seguir.</p>
                    )}
                  </div>
                </>
              )}

              {/* ══ PASO 3: Fecha ══ */}
              {step === 3 && (
                <>
                  <div className="text-center mb-2">
                    <div className="h-14 w-14 rounded-xl bg-duo-amarillo-soft dark:bg-[var(--color-duo-amarillo-soft-dark)] flex items-center justify-center mx-auto mb-3">
                      <HiCalendar className="w-7 h-7 text-duo-amarillo-sombra dark:text-duo-amarillo" />
                    </div>
                    <h2 className="text-xl font-semibold text-titulo dark:text-titulo-dark">¿Cuándo ocurrió?</h2>
                    <p className="text-sm text-suave dark:text-suave-dark mt-1">Fecha del accidente o del hecho</p>
                  </div>

                  <input
                    type="date"
                    autoFocus
                    value={form.fecha_siniestro}
                    max={dayjs().format("YYYY-MM-DD")}
                    onChange={(e) => set("fecha_siniestro", e.target.value)}
                    className="w-full h-14 px-5 rounded-xl border-2 border-linea dark:border-linea-dark bg-surface dark:bg-surface-dark text-[15px] text-titulo dark:text-titulo-dark outline-none focus:border-duo-azul transition-colors dark:[color-scheme:dark]"
                  />

                  <div className="grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((d) => {
                      const fechaStr = dayjs().subtract(d, "day").format("YYYY-MM-DD");
                      const label = d === 0 ? "Hoy" : d === 1 ? "Ayer" : "Anteayer";
                      const active = form.fecha_siniestro === fechaStr;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => set("fecha_siniestro", fechaStr)}
                          className={`h-11 rounded-lg border text-sm font-medium transition-colors ${
                            active
                              ? "bg-duo-amarillo-soft dark:bg-[var(--color-duo-amarillo-soft-dark)] border-duo-amarillo text-duo-amarillo-sombra dark:text-duo-amarillo"
                              : "bg-surface dark:bg-surface-dark border-linea dark:border-linea-dark text-suave dark:text-suave-dark hover:border-duo-azul"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <MiniLabel>N° Reclamo Cía (opcional)</MiniLabel>
                    <input
                      type="text"
                      value={form.nro_reclamo_cia}
                      placeholder="Ej: 456789"
                      onChange={(e) => set("nro_reclamo_cia", e.target.value)}
                      className="w-full h-12 px-4 rounded-xl border-2 border-linea dark:border-linea-dark bg-surface dark:bg-surface-dark text-[15px] text-titulo dark:text-titulo-dark placeholder:text-suave dark:placeholder:text-suave-dark outline-none focus:border-duo-azul transition-colors"
                    />
                  </div>
                </>
              )}

              {/* ══ PASO 4: Relato ══ */}
              {step === 4 && (
                <>
                  <div className="text-center mb-2">
                    <div className="h-14 w-14 rounded-xl bg-duo-azul-soft dark:bg-[var(--color-duo-azul-soft-dark)] flex items-center justify-center mx-auto mb-3">
                      <HiDocumentText className="w-7 h-7 text-duo-azul" />
                    </div>
                    <h2 className="text-xl font-semibold text-titulo dark:text-titulo-dark">¿Cómo ocurrió?</h2>
                    <p className="text-sm text-suave dark:text-suave-dark mt-1">Describí brevemente los hechos</p>
                  </div>

                  <textarea
                    autoFocus
                    rows={5}
                    value={form.descripcion}
                    onChange={(e) => set("descripcion", e.target.value)}
                    placeholder="Ej: El asegurado circulaba por Av. San Martín cuando impactó contra un vehículo que no respetó el semáforo en rojo..."
                    className="w-full px-5 py-4 rounded-xl border-2 border-linea dark:border-linea-dark bg-surface dark:bg-surface-dark text-[15px] text-titulo dark:text-titulo-dark placeholder:text-suave dark:placeholder:text-suave-dark resize-none outline-none focus:border-duo-azul transition-colors"
                  />
                  <p className={`text-xs text-right ${form.descripcion.length < 10 ? "text-suave dark:text-suave-dark" : "text-duo-verde"}`}>
                    {form.descripcion.length} caracteres {form.descripcion.length < 10 ? "(mínimo 10)" : "✓"}
                  </p>
                </>
              )}

              {/* ══ PASO 5: Fotos ══ */}
              {step === 5 && (
                <>
                  <div className="text-center mb-2">
                    <div className="h-14 w-14 rounded-xl bg-duo-violeta-soft dark:bg-[var(--color-duo-violeta-soft-dark)] flex items-center justify-center mx-auto mb-3">
                      <HiPhotograph className="w-7 h-7 text-duo-violeta" />
                    </div>
                    <h2 className="text-xl font-semibold text-titulo dark:text-titulo-dark">Agregá fotos (opcional)</h2>
                    <p className="text-sm text-suave dark:text-suave-dark mt-1">Sacá una foto del daño o elegí de la galería. Si querés, etiquetalas (auto del tercero, papeles…)</p>
                  </div>

                  {initialData?.id ? (
                    /* EDICIÓN: las fotos se guardan directo en el siniestro (no se pierden) */
                    <SiniestroFotosPanel
                      compact
                      siniestroId={initialData.id}
                      onUploadingChange={setFotosSubiendo}
                      responsabilidad={form.responsabilidad}
                    />
                  ) : (
                    /* ALTA: modo BORRADOR, las fotos quedan en memoria hasta guardar */
                    <SiniestroFotosPanel
                      compact
                      draftFotos={draftFotos}
                      onDraftChange={setDraftFotos}
                      onUploadingChange={setFotosSubiendo}
                      responsabilidad={form.responsabilidad}
                    />
                  )}
                </>
              )}

              {/* ══ PASO 6: Tercero ══ */}
              {step === 6 && (
                <>
                  <div className="text-center mb-2">
                    <div className="h-14 w-14 rounded-xl bg-duo-violeta-soft dark:bg-[var(--color-duo-violeta-soft-dark)] flex items-center justify-center mx-auto mb-3">
                      <HiUser className="w-7 h-7 text-duo-violeta" />
                    </div>
                    <h2 className="text-xl font-semibold text-titulo dark:text-titulo-dark">¿Hay un tercero involucrado?</h2>
                    <p className="text-sm text-suave dark:text-suave-dark mt-1">Esta sección es opcional — podés saltearla</p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSkipTercero(false)}
                      className={`flex-1 h-11 rounded-lg border text-sm font-medium transition-colors ${
                        !skipTercero
                          ? "bg-duo-violeta-soft dark:bg-[var(--color-duo-violeta-soft-dark)] border-duo-violeta text-duo-violeta"
                          : "bg-surface dark:bg-surface-dark border-linea dark:border-linea-dark text-suave dark:text-suave-dark hover:border-duo-violeta"
                      }`}
                    >
                      Sí, cargar datos
                    </button>
                    <button
                      type="button"
                      onClick={() => setSkipTercero(true)}
                      className={`flex-1 h-11 rounded-lg border text-sm font-medium transition-colors ${
                        skipTercero
                          ? "bg-duo-verde-soft dark:bg-[var(--color-duo-verde-soft-dark)] border-duo-verde text-duo-verde-sombra dark:text-duo-verde"
                          : "bg-surface dark:bg-surface-dark border-linea dark:border-linea-dark text-suave dark:text-suave-dark hover:border-duo-verde"
                      }`}
                    >
                      No hay tercero
                    </button>
                  </div>

                  {!skipTercero && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                      {[
                        { k: "tercero_nombre",   label: "Nombre del tercero",   ph: "Ej: Juan Pérez",     upper: false },
                        { k: "tercero_telefono", label: "Teléfono",             ph: "Ej: 11 1234-5678",   upper: false },
                        { k: "tercero_patente",  label: "Patente del vehículo", ph: "Ej: ABC123",         upper: true  },
                        { k: "tercero_compania", label: "Compañía de seguro",   ph: "Ej: Sancor Seguros", upper: false },
                      ].map(({ k, label, ph, upper }) => (
                        <div key={k}>
                          <MiniLabel>{label}</MiniLabel>
                          <input
                            type="text"
                            value={form[k]}
                            placeholder={ph}
                            onChange={(e) => set(k, upper ? e.target.value.toUpperCase() : e.target.value)}
                            className="w-full h-12 px-4 rounded-xl border-2 border-linea dark:border-linea-dark bg-surface dark:bg-surface-dark text-[15px] text-titulo dark:text-titulo-dark placeholder:text-suave dark:placeholder:text-suave-dark outline-none focus:border-duo-violeta transition-colors"
                          />
                        </div>
                      ))}
                    </motion.div>
                  )}
                </>
              )}

            </motion.div>
          </AnimatePresence>
        </div>

        {/* ── Footer: botones (fijo) ── */}
        <div className="shrink-0 px-5 sm:px-6 pb-6 pt-4 flex gap-3 border-t border-linea dark:border-linea-dark">
          {step > 1 && (
            <button
              type="button"
              onClick={goBack}
              disabled={fotosSubiendo}
              className="h-12 px-4 sm:px-5 rounded-xl bg-surface dark:bg-surface-dark hover:brightness-95 text-titulo dark:text-titulo-dark font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <HiArrowLeft className="w-4 h-4" /> Volver
            </button>
          )}

          {!esUltimo ? (
            <button
              type="button"
              onClick={goNext}
              disabled={!canNext() || fotosSubiendo}
              className={`flex-1 h-12 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-colors ${
                canNext() && !fotosSubiendo
                  ? "bg-duo-azul text-white hover:brightness-110"
                  : "bg-surface dark:bg-surface-dark text-suave dark:text-suave-dark cursor-not-allowed"
              }`}
            >
              {fotosSubiendo ? (
                <>
                  <div className="w-4 h-4 border-2 border-duo-azul border-t-transparent rounded-full animate-spin" />
                  Subiendo fotos…
                </>
              ) : (
                <>Siguiente <HiArrowRight className="w-4 h-4" /></>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || fotosSubiendo}
              className={`flex-1 h-12 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-colors ${
                submitting
                  ? "bg-duo-verde/70 text-white cursor-wait"
                  : "bg-duo-verde text-white hover:brightness-110"
              }`}
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <HiCheckCircle className="w-4 h-4" />
                  Guardar siniestro
                </>
              )}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
