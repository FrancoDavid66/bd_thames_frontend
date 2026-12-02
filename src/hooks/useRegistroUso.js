// src/hooks/useRegistroUso.js
//
// 📊 USO DE LA APP (02/12/2026, pedido de Franco: «¿en qué sección se usa más la aplicación?»)
//
// Anota solo, sin que los chicos hagan nada:
//   · VISITA → a qué sección entró y cuántos segundos ACTIVO estuvo.
//       El reloj se frena si la pestaña no se ve o si no tocan nada (mouse, teclado, dedo) por 2 minutos.
//       Ej: Mica entra a Pagos, cobra y se va a Pólizas a los 3 min → «Pagos · 180 s».
//   · CLIC   → qué botón tocó, con su texto. Ej: «Pagos · Cobrar».
//       No se anotan los botones del menú ni textos con números (montos, patentes, DNI).
// Se manda al servidor en lotes cada 30 s y al cerrar o esconder la pestaña (POST /api/uso/).
// Lo ve SOLO el admin en «📊 Uso de la app» (/uso).
//
// Uso: <RegistroUso /> una sola vez, adentro del Router, cuando hay usuario.
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import api from "../services/api";

// Las secciones con el MISMO nombre que en el menú (y que en uso/secciones.py del backend).
// La más larga primero: /polizas/renovaciones antes que /polizas.
const SECCIONES = [
  ["/polizas/renovaciones", "Renovaciones"],
  ["/polizas/bajas", "Bajas"],
  ["/polizas", "Pólizas"],
  ["/solicitudes", "Emisión"],
  ["/pagos", "Pagos"],
  ["/balanzes", "Balances"],
  ["/mensajes", "Mensajes"],
  ["/whatsapp", "WhatsApp"],
  ["/siniestros", "Siniestros"],
  ["/legales", "Consultas"],
  ["/gestoria", "Gestoría"],
  ["/clientes", "Clientes"],
  ["/ranking", "Ranking"],
  ["/cuponeras", "Cuponeras"],
  ["/cotizaciones", "Cotizador"],
  ["/estadisticas", "Estadísticas"],
  ["/atencion", "Atención"],
  ["/admin", "Configuración"],
  ["/juego", "Minijuego"],
  ["/control-diario", "Control diario"],
  ["/tareas", "Tareas"],
  ["/recaudacion", "Recaudación"],
  ["/servicios", "Servicios fijos"],
  ["/comisiones", "Comisiones"],
];
const NO_CONTAR = ["/uso", "/login"]; // la propia pantalla de uso no cuenta

export function seccionDe(pathname) {
  const p = (pathname || "/").replace(/\/+$/, "") || "/";
  if (NO_CONTAR.some((x) => p === x || p.startsWith(`${x}/`))) return null;
  if (p === "/") return "Inicio";
  const hit = SECCIONES.find(([pre]) => p === pre || p.startsWith(`${pre}/`));
  return hit ? hit[1] : null;
}

const INACTIVO_MS = 2 * 60 * 1000; // 2 min sin tocar nada = no está usando la app
const TICK_MS = 5000;
const ENVIO_MS = 30000;
const MAX_COLA = 300;

const esCelu = () =>
  (typeof window !== "undefined" && window.matchMedia?.("(max-width: 768px)").matches) ||
  /Android|iPhone|iPad/i.test(typeof navigator !== "undefined" ? navigator.userAgent : "");

// Estado del módulo (uno solo por pestaña).
let actual = null; // { s, r, inicio, ms, sigue }
let cola = [];
let ultimaActividad = Date.now();
let ultimoTick = Date.now();

function hayToken() {
  try {
    return !!localStorage.getItem("access_token");
  } catch {
    return false;
  }
}

function cerrarVisita() {
  if (!actual) return;
  const seg = Math.round(actual.ms / 1000);
  if (seg >= 1) {
    cola.push({ t: "v", s: actual.s, r: actual.r, i: actual.inicio.toISOString(), seg, m: esCelu(), sg: actual.sigue || undefined });
  }
  actual = null;
}

function abrirVisita(s, r, sigue = false) {
  actual = s ? { s, r, inicio: new Date(), ms: 0, sigue } : null;
  ultimoTick = Date.now();
}

function tick() {
  const ahora = Date.now();
  const paso = Math.min(ahora - ultimoTick, TICK_MS * 2);
  ultimoTick = ahora;
  if (!actual) return;
  const visible = typeof document === "undefined" || document.visibilityState === "visible";
  if (visible && ahora - ultimaActividad < INACTIVO_MS) actual.ms += paso;
}

async function enviar() {
  if (!cola.length || !hayToken()) return;
  const lote = cola.slice(0, 100);
  cola = cola.slice(100);
  try {
    await api.post("uso/", { eventos: lote });
  } catch {
    // Si falla (sin internet), lo volvemos a intentar en el próximo envío (sin pasarnos de largo).
    cola = [...lote, ...cola].slice(-MAX_COLA);
  }
}

function enviarAlCerrar() {
  // Al esconder / cerrar la pestaña: fetch con keepalive (sale aunque se cierre la página).
  if (!cola.length || !hayToken()) return;
  const lote = cola.slice(0, 100);
  cola = cola.slice(100);
  try {
    const base = String(api.defaults.baseURL || "").replace(/\/?$/, "/");
    fetch(`${base}uso/`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("access_token")}` },
      body: JSON.stringify({ eventos: lote }),
    }).catch(() => {});
  } catch {
    /* nada */
  }
}

function textoDelBoton(el) {
  const crudo = el.getAttribute("aria-label") || el.getAttribute("title") || el.innerText || el.textContent || "";
  const t = crudo.split("\n").map((x) => x.trim()).filter(Boolean)[0] || "";
  if (!t || t.length > 40) return "";
  if (/\d/.test(t)) return ""; // montos, patentes, DNI, fechas: no
  return t;
}

export default function RegistroUso() {
  const { pathname } = useLocation();

  // Cambió de sección → se cierra la visita anterior y empieza otra.
  useEffect(() => {
    if (!hayToken()) return;
    tick();
    cerrarVisita();
    abrirVisita(seccionDe(pathname), pathname);
  }, [pathname]);

  useEffect(() => {
    const actividad = () => {
      ultimaActividad = Date.now();
    };
    const clic = (e) => {
      actividad();
      if (!actual || !hayToken()) return;
      const el = e.target?.closest?.('button, a, [role="button"]');
      if (!el || el.closest("nav, aside, [data-uso-ignorar]")) return; // el menú ya cuenta como visita
      const b = textoDelBoton(el);
      if (b) cola.push({ t: "c", s: actual.s, b, i: new Date().toISOString() });
    };
    const visibilidad = () => {
      tick();
      if (document.visibilityState === "hidden") {
        // Se guarda lo que lleva y sigue la MISMA visita cuando vuelva (no cuenta como visita nueva).
        const sec = actual?.s;
        const ruta = actual?.r;
        cerrarVisita();
        enviarAlCerrar();
        if (sec) abrirVisita(sec, ruta, true);
      } else {
        ultimaActividad = Date.now();
        ultimoTick = Date.now();
      }
    };
    const alCerrar = () => {
      tick();
      cerrarVisita();
      enviarAlCerrar();
    };

    const eventos = ["mousemove", "keydown", "touchstart", "scroll", "wheel"];
    eventos.forEach((ev) => window.addEventListener(ev, actividad, { passive: true }));
    document.addEventListener("click", clic, true);
    document.addEventListener("visibilitychange", visibilidad);
    window.addEventListener("pagehide", alCerrar);
    const reloj = window.setInterval(tick, TICK_MS);
    const envio = window.setInterval(() => {
      tick();
      // Las visitas largas (ej. toda la mañana en Pagos) se mandan de a pedazos.
      if (actual && actual.ms >= 5 * 60 * 1000) {
        const { s, r } = actual;
        cerrarVisita();
        abrirVisita(s, r, true);
      }
      enviar();
    }, ENVIO_MS);

    return () => {
      eventos.forEach((ev) => window.removeEventListener(ev, actividad));
      document.removeEventListener("click", clic, true);
      document.removeEventListener("visibilitychange", visibilidad);
      window.removeEventListener("pagehide", alCerrar);
      window.clearInterval(reloj);
      window.clearInterval(envio);
      alCerrar();
    };
  }, []);

  return null;
}
