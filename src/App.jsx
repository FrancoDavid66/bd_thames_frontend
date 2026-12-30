// src/App.jsx
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
// ⚡ Cada pantalla se baja recién cuando se abre (antes la app entera pesaba
//    6,4 MB y se bajaba toda al entrar, incluso el portal del cliente).
import lazyConReintento, { CargandoPantalla } from "./utils/lazyConReintento";
// 📡 Datos en vivo: el cartero (pregunta cada 20 s si cambió algo) y el hook para anotarse.
import { iniciar as iniciarVivo, detener as detenerVivo, disponible as vivoDisponible } from "./services/vivo";
import useDatosVivos from "./hooks/useDatosVivos";
import { useSelector, useDispatch } from "react-redux";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

// 🏷️ El logo sale de la MARCA del usuario (THAMES o MALVINAS)
import { useMarca } from "./marca/MarcaContext";

// 🚀 IMPORTACIONES DE SEGURIDAD
import { useAuth, BIENVENIDA_KEY } from "./context/AuthContext";
import { LoginPage } from "./pages/LoginPage";

import Sidebar from "./components/layout/Sidebar";
import FooterNav from "./components/layout/FooterNav";
import Header from "./components/layout/Header";
// 🧠 Preferencias del menú (sidebar/footer + abierto/cerrado) con memoria
import useMenuPrefs from "./hooks/useMenuPrefs";
import RegistroUso from "./hooks/useRegistroUso";

const HomePage = lazyConReintento(() => import("./pages/HomePage"));
const ClientesPage = lazyConReintento(() => import("./pages/ClientesPage"));
const PolizasPage = lazyConReintento(() => import("./pages/PolizasPage"));
const PagosPage = lazyConReintento(() => import("./pages/PagosPage"));
// 💬 Mensajes: reporte de contactos + control de lo que se mandó por WhatsApp
const MensajesPage = lazyConReintento(() => import("./pages/MensajesPage"));
const SiniestrosPage = lazyConReintento(() => import("./pages/SiniestrosPage"));
// ⚖️ LEGALES: casos, turnos con el abogado y "Cargar una denuncia" (la ficha
//    del caso vive adentro de LegalesPage: /legales/:id)
const LegalesPage = lazyConReintento(() => import("./pages/LegalesPage"));
import AbogadoLayout, { InicioAbogado } from "./components/legales/AbogadoLayout";
import EntradaTelon from "./components/layout/EntradaTelon";
// 🚗 NUEVA APP: GESTORÍA (trámites del automotor derivados a gestores)
const GestoriaPage = lazyConReintento(() => import("./pages/GestoriaPage"));
const ClienteProfilePage = lazyConReintento(() => import("./pages/ClienteProfilePage"));
const PolizaDetails = lazyConReintento(() => import("./components/polizas/PolizaDetails"));
const BalanzesPage = lazyConReintento(() => import("./pages/BalanzesPage"));
const SolicitudesPage = lazyConReintento(() => import("./pages/SolicitudesPage"));
const CuponerasPage = lazyConReintento(() => import("./pages/CuponerasPage"));
const EstadisticasPage = lazyConReintento(() => import("./pages/EstadisticasPage"));
const RenovacionesPage = lazyConReintento(() => import("./pages/RenovacionesPage"));
const BajasPage = lazyConReintento(() => import("./pages/BajasPage"));
const RecaudacionPage = lazyConReintento(() => import("./pages/RecaudacionPage"));

// 🚀 NUEVA APP: SERVICIOS Y GASTOS FIJOS
const ServiciosPage = lazyConReintento(() => import("./pages/ServiciosPage"));
// 📲 WhatsApp oficial (YCloud): panel de respuestas por línea — solo admin
const WhatsAppPage = lazyConReintento(() => import("./pages/WhatsAppPage"));
// ⭐ Atención a clientes: quejas, opiniones, QR de cada oficina y fotos (solo admin, 25/11/2026).
const AtencionPage = lazyConReintento(() => import("./pages/AtencionPage"));
// 📊 Uso de la app (solo admin) + el registro automático de qué secciones se usan.
const UsoAppPage = lazyConReintento(() => import("./pages/UsoAppPage"));
// 🏛️ Agenda de mediaciones (04/12/2026): se hacen en 5 Esquinas
const MediacionesPage = lazyConReintento(() => import("./pages/MediacionesPage"));
const PapelesAutoPage = lazyConReintento(() => import("./pages/PapelesAutoPage")); // 🚗 Auto al día (30/12/2026)
// 🚀 Thunk de contadores
import { fetchContadoresServicios } from "./store/slices/serviciosSlice";
import { invalidarCachesVivo } from "./store/slices/pagosSlice";
import { invalidarCacheSiniestrosCliente } from "./hooks/useSiniestrosCliente";
import { invalidarCacheAlertasCliente } from "./hooks/useAlertasCliente";
import { ding, pedirPendientes as pedirWhatsAppPendientes, prepararSonido, sonidoActivo } from "./services/whatsapp";
import { contarQuejasNuevas } from "./services/opiniones";
import { veMediaciones } from "./services/mediaciones";

// 🚀 NUEVA APP: COTIZACIONES
const CotizacionesPage = lazyConReintento(() => import("./pages/CotizacionesPage"));

// 🚀 NUEVA APP: PANEL DE ADMINISTRADOR
const AdminPage = lazyConReintento(() => import("./pages/AdminPage"));

// 🆕 NUEVA APP: TAREAS DEL DÍA
const TareasPage = lazyConReintento(() => import("./pages/TareasPage"));
// 🆕 NUEVA APP: CONTROL DIARIO (tareas fijas con foto)
const ControlDiarioPage = lazyConReintento(() => import("./pages/ControlDiarioPage"));
const RankingPage = lazyConReintento(() => import("./pages/RankingPage"));
// 🎮 MINIJUEGO "SINIESTRO CERO" (auto que esquiva el tráfico)
const JuegoPage = lazyConReintento(() => import("./pages/JuegoPage"));
import CierreCajaReminder from "./components/recaudacion/CierreCajaReminder";
// 💳 Cartel "esta póliza estaba dada de baja" al cobrarla (ver utils/pagos/avisoReactivacion.js)
import AvisoPolizaReactivada from "./components/polizas/AvisoPolizaReactivada";
import AvisoPedirOpinion from "./components/opiniones/AvisoPedirOpinion";

// 🆕 PÁGINA PÚBLICA: cupones de robo (el cliente confirma su pago, sin login)
const CuponPublicoPage = lazyConReintento(() => import("./pages/CuponPublicoPage"));
const PortalAseguradoPage = lazyConReintento(() => import("./pages/PortalAseguradoPage"));
const PortalCodigoPage = lazyConReintento(() => import("./pages/PortalCodigoPage")); // 🔗 link corto /p/<código>
// 🛠️ Panel de administración del Portal del Asegurado (lo usa la oficina).
const PanelPortalPage = lazyConReintento(() => import("./pages/PanelPortalPage"));
// ⚖️ PÁGINA PÚBLICA: "Mi caso" (expediente legal, sin login)
const MiCasoPage = lazyConReintento(() => import("./pages/MiCasoPage"));
// 🚗 PÁGINA PÚBLICA: "Mi trámite" (seguimiento del trámite de gestoría, sin login)
const MiTramitePage = lazyConReintento(() => import("./pages/MiTramitePage"));
// 📲 "TUVE UN SINIESTRO" (sin login): el cliente avisa el siniestro apenas le pasa (23/11/2026).
const AvisoSiniestroPage = lazyConReintento(() => import("./pages/AvisoSiniestroPage"));
// ⭐ "¿CÓMO LO ATENDIMOS?" (sin login): el cliente puntúa la atención y puede dejar una queja (25/11/2026).
const OpinarPage = lazyConReintento(() => import("./pages/OpinarPage"));

// 🎉 El logo de bienvenida ("Preparando tu entorno...") sale SOLO cuando
//    recién iniciás sesión. La marca la pone el login (ver AuthContext) y
//    acá se consume una vez. Abrir una ventana nueva (ej: "ver póliza") NO
//    la tiene → entra directo, sin esperar el logo.

function App() {
  // 🎨 El tema (claro/oscuro) ahora lo maneja ThemeProvider (context).
  //    Ya no se lee de Redux ni se aplica la clase 'dark' desde acá.
  const location = useLocation();
  const dispatch = useDispatch();

  // 🚀 EXTRAEMOS DATOS DE AUTENTICACIÓN
  const { user, loading } = useAuth();
  // 🏷️ THAMES o MALVINAS (según la oficina del que entró)
  const marca = useMarca();
  // 🚗 El GESTOR es alguien de afuera. 27/11/2026: usa la app del abogado (Consultas, lo que le derivan).
  const esGestor = user?.perfil?.rol === "GESTOR";
  // 🚗 26/11/2026: Gestoría se unió a Consultas → la sección vieja queda SOLO para el admin (archivo y gestorías).
  const veGestoria = user?.perfil?.rol === "ADMIN";
  // ⚖️ El ABOGADO también es de afuera: solo usa Legales (sus casos).
  // ✍️ 25/11/2026: la ESCRIBANA usa la misma app del abogado (sin Siniestros).
  const esEscribana = user?.perfil?.rol === "ESCRIBANO";
  // 🚗 27/11/2026: la GESTORÍA también usa la app del abogado (Consultas: lo que le derivan), sin Siniestros.
  const esAbogadoRol = user?.perfil?.rol === "ABOGADO" || esEscribana || esGestor;
  const veLegales = ["ADMIN", "OFICINA"].includes(user?.perfil?.rol);
  const soloUnModulo = esGestor || esAbogadoRol;
  // 💬 WhatsApp (YCloud): por ahora solo lo ve el admin.
  const veWhatsApp = user?.perfil?.rol === "ADMIN" || user?.rol === "ADMIN";

  // 🎭 ENTRADA «TELÓN» (17/11/2026): reemplaza a la pantalla de bienvenida de antes.
  //    Arranca APAGADA. Solo se prende una vez por login (ver useEffect abajo) y para
  //    TODOS los roles (también el abogado y la gestora, que antes no tenían nada).
  const [entrada, setEntrada] = useState(false);

  const isMobile = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1023.5px)").matches,
    []
  );

  // 🧠 Estado del menú CON MEMORIA (localStorage, clave propia que el logout no borra).
  //    Ya NO hay "modos": el sidebar y el footer COEXISTEN y cada uno se
  //    muestra/esconde con su propia lengüeta, de forma independiente.
  //      - sidebarOpen:   1ra vez CERRADO; después recuerda.
  //      - footerVisible: 1ra vez VISIBLE; después recuerda.
  //    Se sincroniza entre pestañas/ventanas.
  const {
    sidebarOpen,
    setSidebarOpen,
    openSidebar,
    closeSidebar: closeSidebarPref,
    footerVisible,
    showFooter,
    hideFooter,
  } = useMenuPrefs();

  // --- Contadores de Solicitudes ---
  const [solPendienteAlta, setSolPendienteAlta] = useState(0);
  const [solPendienteEnvio, setSolPendienteEnvio] = useState(0);

  // --- Contadores de Cuponeras ---
  const [cuponPendientes, setCuponPendientes] = useState(0);
  const [cuponPorVencer7, setCuponPorVencer7] = useState(0);
  const [cuponVencidas, setCuponVencidas] = useState(0);

  // --- Contador Renovaciones ---
  const [renovacionesPendientes, setRenovacionesPendientes] = useState(0);

  // --- Contador Bajas ---
  const [bajasPendientes, setBajasPendientes] = useState(0);

  // --- Contador Siniestros abiertos (no cerrados) ---
  const [siniestrosAbiertos, setSiniestrosAbiertos] = useState(0);

  // 🚀 NUEVO: Contador de servicios fijos (vencidos + por vencer ≤3d)
  const [serviciosAlertas, setServiciosAlertas] = useState(0);

  // 🆕 Contador Control Diario: tareas fijas de HOY que faltan hacer (sin foto).
  const [controlDiarioPendientes, setControlDiarioPendientes] = useState(0);

  // 🚗 Contador Gestoría: trámites DEMORADOS (7 días o más sin moverse).
  const [gestoriaDemorados, setGestoriaDemorados] = useState(0);

  // ⚖️ Contador Legales: fechas vencidas sin marcar + casos demorados (30 días sin novedades).
  const [legalesAlertas, setLegalesAlertas] = useState(0);

  // 💬 Contador WhatsApp (solo admin): clientes que escribieron y esperan respuesta
  //    (y todavía se les puede contestar: ventana de 24 h abierta).
  const [whatsappEsperando, setWhatsappEsperando] = useState(0);
  const [quejasNuevas, setQuejasNuevas] = useState(0); // ⭐ quejas de clientes sin leer (solo admin)
  const ultimoEntranteRef = useRef(null); // último mensaje de un cliente que ya vimos (para el "ding")

  // ====== Helper: API ROOT ======
  const getApiRoot = () => {
    const raw = (
      (typeof window !== "undefined" &&
        (window.__API_URL__ || window.API_URL || window.API_BASE)) ||
      import.meta?.env?.VITE_API_BASE ||
      import.meta?.env?.VITE_API_URL ||
      ""
    ).toString().trim();

    if (!raw) return "/api/";
    let base = raw.endsWith("/") ? raw : `${raw}/`;
    if (/\/api\/?$/i.test(base)) return base.replace(/\/api\/?$/i, "/api/");
    return `${base}api/`;
  };

  // ====== Helper: oficina scope ======
  const getScopedOficina = (key) => {
    try {
      const sp = new URLSearchParams(location.search || "");
      const fromUrl = (sp.get("oficina") || "").toString().trim();
      if (fromUrl) {
        try {
          localStorage.setItem(key, fromUrl);
        } catch {}
        return fromUrl;
      }
    } catch {}

    try {
      return (localStorage.getItem(key) || "").toString().trim();
    } catch {
      return "";
    }
  };

  // ====== Polling Config ======
  const DISABLE_POLL = String(import.meta?.env?.VITE_DISABLE_COUNTERS_POLL || "").toLowerCase() === "true";

  const API_BASE = useMemo(() => {
    const raw = (import.meta?.env?.VITE_API_BASE && String(import.meta.env.VITE_API_BASE).trim()) ||
                (import.meta?.env?.VITE_API_URL && String(import.meta.env.VITE_API_URL).trim()) ||
                (window.__API_URL__ || "");
    const base = raw.toString().trim();
    if (!base) return "";
    return base.endsWith("/") ? base : `${base}/`;
  }, []);

  const EXPLICIT_COUNTERS_URL = useMemo(() => {
    const url = (import.meta?.env?.VITE_COUNTERS_URL || "").toString().trim();
    return url || null;
  }, []);

  // Fetch genérico con credenciales
  const fetchJSON = async (url) => {
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  };

  // ====== Solicitudes: fetch ======
  const tryFetchCounters = async () => {
    if (DISABLE_POLL || !user) return;
    if (EXPLICIT_COUNTERS_URL) {
      const data = await fetchJSON(EXPLICIT_COUNTERS_URL);
      if (data) {
        const root = data?.solicitudes ?? data ?? {};
        setSolPendienteAlta(Number(root.pendiente_alta || 0));
        setSolPendienteEnvio(Number(root.pendiente_envio || 0));
      }
      return;
    }
    const url = API_BASE ? `${API_BASE}solicitudes/counters` : "/api/solicitudes/counters";
    const data = await fetchJSON(url);
    if (data) {
        const root = data?.solicitudes ?? data ?? {};
        setSolPendienteAlta(Number(root.pendiente_alta || 0));
        setSolPendienteEnvio(Number(root.pendiente_envio || 0));
    }
  };

  // ====== Cuponeras: fetch ======
  const fetchCuponerasCounters = async () => {
    if (!user) return;
    try {
      const apiRoot = getApiRoot();
      const oficina = getScopedOficina("scope.cuponeras.oficina");
      const qs = new URLSearchParams();
      qs.set("solo_ultimo", "1");
      if (oficina) qs.set("oficina", oficina);

      const data = await fetchJSON(`${apiRoot}polizas/cupones-robo/counters/?${qs.toString()}`);
      if (data) {
        setCuponPendientes(Number(data.pendientes || 0));
        setCuponPorVencer7(Number(data.por_vencer_7 || 0));
        setCuponVencidas(Number(data.vencidas || 0));
      }
    } catch {}
  };

  // ====== Renovaciones: fetch ======
  const fetchRenovacionesCounters = async () => {
    if (!user) return;
    try {
      const apiRoot = getApiRoot();
      const oficina = getScopedOficina("scope.renovaciones.oficina");
      const qs = new URLSearchParams();
      qs.set("dias", "30");
      qs.set("solo_pendientes", "1");
      if (oficina) qs.set("oficina", oficina);

      const data = await fetchJSON(`${apiRoot}polizas/renovaciones/?${qs.toString()}`);
      if (data) setRenovacionesPendientes(Number(data?.count ?? 0));
    } catch {}
  };

  // ====== Bajas: fetch ======
  const fetchBajasCountersApp = async () => {
    if (!user) return;
    try {
      const apiRoot = getApiRoot();
      const data = await fetchJSON(`${apiRoot}bajas/operativo/counters/?dias=15`);
      if (data) setBajasPendientes(Number(data.pendiente_envio) || 0);
    } catch {}
  };

  // ====== Siniestros abiertos: fetch ======
  const fetchSiniestrosCount = async () => {
    if (!user) return;
    try {
      const apiRoot = getApiRoot();
      // 🆕 09/10: `abiertos=1` → sin los cerrados (antes el número los contaba también).
      const data = await fetchJSON(`${apiRoot}siniestros/?page_size=1&abiertos=1`);
      if (data) setSiniestrosAbiertos(Number(data.count) || 0);
    } catch {}
  };

  // 🆕 ====== Control Diario: fetch (tareas fijas de hoy sin hacer) ======
  //    Suma TODAS las tareas de hoy que NO están cumplidas (sin foto), de las
  //    oficinas que devuelve el endpoint: para un empleado es su oficina; para
  //    un admin, todas. La respuesta trae { oficinas: [{ tareas: [{ cumplida }] }] }.
  const fetchControlDiarioCount = async () => {
    if (!user) return;
    try {
      const apiRoot = getApiRoot();
      const data = await fetchJSON(`${apiRoot}tareas-fijas/dia/`);
      let pend = 0;
      const ofis = Array.isArray(data?.oficinas) ? data.oficinas : [];
      for (const o of ofis) {
        const tareas = Array.isArray(o?.tareas) ? o.tareas : [];
        pend += tareas.filter((t) => !t?.cumplida).length;
      }
      setControlDiarioPendientes(pend);
    } catch {
      setControlDiarioPendientes(0);
    }
  };

  // 🚗 ====== Gestoría: demorados (admin y oficina; la oficina, los suyos) ======
  const fetchGestoriaCount = async () => {
    if (!user || !veGestoria) {
      setGestoriaDemorados(0);
      return;
    }
    try {
      const apiRoot = getApiRoot();
      const data = await fetchJSON(`${apiRoot}gestoria/resumen/`);
      if (data) setGestoriaDemorados(Number(data.demorados) || 0);
    } catch {
      /* se reintenta con el próximo refresco */
    }
  };

  // ⚖️ ====== Legales: vencidas + demorados (admin y oficina; la oficina, los suyos) ======
  const fetchLegalesCount = async () => {
    if (!user || !veLegales) {
      setLegalesAlertas(0);
      return;
    }
    try {
      const apiRoot = getApiRoot();
      const data = await fetchJSON(`${apiRoot}legales/resumen/`);
      if (data) setLegalesAlertas(Number(data.alertas) || 0);
    } catch {
      /* se reintenta con el próximo refresco */
    }
  };

  // ⭐ ====== Quejas de clientes sin leer (solo admin) → globito en «Atención» ======
  const fetchQuejasNuevas = async () => {
    if (!user || !veWhatsApp) {
      setQuejasNuevas(0);
      return;
    }
    try {
      const data = await contarQuejasNuevas();
      setQuejasNuevas(Number(data?.nuevas) || 0);
    } catch {
      /* se reintenta con el próximo refresco */
    }
  };

  // 💬 ====== WhatsApp: esperando respuesta + "ding" (solo admin) ======
  //    Ejemplo: entra «Hola, choqué» → el cartero avisa "whatsapp" → acá se pide
  //    el contador (globito rojo en el menú), suena el ding y la pestaña dice «(1) THAMES».
  const fetchWhatsAppPendientes = async () => {
    if (!user || !veWhatsApp) {
      setWhatsappEsperando(0);
      return;
    }
    try {
      const data = await pedirWhatsAppPendientes();
      setWhatsappEsperando(Number(data?.esperando) || 0);
      const id = Number(data?.ultimo_entrante?.id) || 0;
      const antes = ultimoEntranteRef.current;
      ultimoEntranteRef.current = Math.max(antes || 0, id);
      // La primera vez solo anotamos dónde estamos (no suena por lo viejo).
      if (antes !== null && id > antes && sonidoActivo()) ding();
    } catch {
      /* se reintenta con el próximo aviso */
    }
  };

  // 🚀 ====== Servicios Fijos: fetch (solo admin) ======
  const fetchServiciosCounters = async () => {
    if (!user) return;
    const isAdmin = user?.perfil?.rol === "ADMIN" || user?.rol === "ADMIN";
    if (!isAdmin) {
      setServiciosAlertas(0);
      return;
    }
    try {
      const result = await dispatch(fetchContadoresServicios()).unwrap();
      setServiciosAlertas(Number(result?.total_alertas) || 0);
    } catch {
      setServiciosAlertas(0);
    }
  };

  // ========================================================
  // 🚀 USE-EFFECTS
  // ========================================================

  // 🚀 BIENVENIDA — solo justo después de iniciar sesión.
  //    🐛 Antes la marca de "ya la mostré" vivía en la pestaña: cada ventana
  //       nueva (abrir una póliza aparte) volvía a mostrar el logo 2 segundos.
  //       Ahora la pone el login → solo sale al entrar con usuario y clave.
  //    Depende de "hay usuario sí/no" (no del objeto entero): si el usuario se
  //    refresca por atrás, no se vuelve a disparar ni queda trabado.
  const hayUsuario = Boolean(user);
  useEffect(() => {
    if (!hayUsuario) {
      setEntrada(false);
      return undefined;
    }
    let recienEntro = false;
    try { recienEntro = sessionStorage.getItem(BIENVENIDA_KEY) === "1"; } catch { /* nada */ }
    if (!recienEntro) return undefined;
    try { sessionStorage.removeItem(BIENVENIDA_KEY); } catch { /* nada */ }
    setEntrada(true);
    // El telón se saca solo al subir; esto es solo por las dudas (nunca traba la app).
    const timer = setTimeout(() => setEntrada(false), 9000);
    return () => clearTimeout(timer);
  }, [hayUsuario]);
  // 🎭 El telón de entrada (lo mismo en las tres pantallas: oficina, gestora y abogado).
  const telon = entrada ? <EntradaTelon user={user} marca={marca} onTerminado={() => setEntrada(false)} /> : null;

  // 🚀 CONTADORES DEL MENÚ — una sola función los pide todos.
  //    ⚡ Antes se pedían los 7 en CADA cambio de pantalla, cada 60 s aunque la
  //    pestaña estuviera minimizada, y además la lista COMPLETA de solicitudes
  //    cada 5 s (~22 pedidos por minuto por pestaña). Ahora:
  //      · al iniciar sesión;
  //      · 📡 EN VIVO: cuando el cartero avisa que cambió un tema, se pide
  //        SOLO el contador de ese tema (ej: cambió "siniestros" → 1 pedido);
  //      · respaldo cada 5 min con la pestaña a la vista (cosas que cambian
  //        con el paso del tiempo, ej: una póliza que entra en renovación).
  //      · Si el servidor todavía no tiene el cartero: como antes (60 s, y al
  //        navegar o volver a la pestaña si pasaron 30 s).
  const ultimoRefrescoRef = useRef(0);
  const refrescarRef = useRef(() => {});
  refrescarRef.current = () => {
    ultimoRefrescoRef.current = Date.now();
    if (soloUnModulo) return; // 🚗⚖️ el gestor y el abogado no usan los contadores del menú (y el servidor se los niega)
    fetchGestoriaCount();
    fetchLegalesCount();
    tryFetchCounters();
    fetchCuponerasCounters();
    fetchRenovacionesCounters();
    fetchBajasCountersApp();
    fetchSiniestrosCount();
    fetchServiciosCounters();
    fetchControlDiarioCount();
    fetchWhatsAppPendientes();
    fetchQuejasNuevas();
  };
  const refrescarSiViejoRef = useRef(() => {});
  refrescarSiViejoRef.current = (ms = 30_000) => {
    if (Date.now() - ultimoRefrescoRef.current >= ms) refrescarRef.current();
  };

  // 📡 Cambió algo → pedimos solo los contadores de esos temas.
  const refrescarPorTemaRef = useRef(() => {});
  refrescarPorTemaRef.current = (temas = []) => {
    const t = new Set(temas);
    const toca = (...lista) => lista.some((x) => t.has(x));
    if (toca("solicitudes")) tryFetchCounters();
    if (toca("cupones", "polizas")) fetchCuponerasCounters();
    if (toca("polizas", "cuotas", "bajas")) fetchRenovacionesCounters();
    if (toca("bajas", "polizas", "cuotas")) fetchBajasCountersApp();
    if (toca("siniestros")) fetchSiniestrosCount();
    if (toca("tareas")) fetchControlDiarioCount();
    if (toca("servicios")) fetchServiciosCounters();
    if (toca("gestoria")) fetchGestoriaCount();
    if (toca("legales")) fetchLegalesCount();
    if (toca("whatsapp")) fetchWhatsAppPendientes();
    if (toca("quejas")) fetchQuejasNuevas();
  };
  useDatosVivos(
    ["solicitudes", "cupones", "polizas", "cuotas", "bajas", "siniestros", "tareas", "servicios", "gestoria", "legales", "whatsapp", "quejas"],
    (temas) => refrescarPorTemaRef.current(temas),
    { activo: !!user && !soloUnModulo, siempre: true }
  );

  // 📡 Cambió algo → se vacían las memorias rápidas que quedaron viejas:
  //    · cuota/pago/póliza/cliente → las de Pagos (búsquedas, cuotas, historial);
  //    · siniestros → la de "¿este cliente tiene siniestros abiertos?".
  useDatosVivos(
    ["cuotas", "pagos", "polizas", "clientes", "siniestros"],
    (temas) => {
      const t = new Set(temas || []);
      if (["cuotas", "pagos", "polizas", "clientes"].some((x) => t.has(x))) {
        dispatch(invalidarCachesVivo([...t]));
      }
      if (t.has("siniestros")) {
        invalidarCacheSiniestrosCliente();
        invalidarCacheAlertasCliente();
      }
    },
    { activo: !!user && !soloUnModulo, siempre: true }
  );

  // 💬 WhatsApp: el número de clientes esperando también va en la pestaña del
  //    navegador («(2) THAMES»), así se ve aunque estés en otra pestaña.
  //    Y se deja listo el parlante para el ding (los navegadores piden un clic antes).
  useEffect(() => {
    if (veWhatsApp) prepararSonido();
    const n = veWhatsApp ? whatsappEsperando : 0; // al cerrar sesión se saca el número
    const base = document.title.replace(/^\(\d+\) /, "");
    document.title = n > 0 ? `(${n}) ${base}` : base;
  }, [veWhatsApp, whatsappEsperando, marca?.tituloPestana]);
  useEffect(() => {
    if (!user) ultimoEntranteRef.current = null; // otra sesión: arranca de cero (sin ding por lo viejo)
  }, [user]);

  // 📡 El cartero anda mientras haya sesión (1 solo para toda la app).
  useEffect(() => {
    if (user) iniciarVivo();
    else detenerVivo();
  }, [user]);

  // Cada cuánto se refresca TODO por las dudas: 5 min con el cartero andando;
  // si el servidor no lo tiene todavía, como antes.
  const respaldoMs = (sinCartero) => (vivoDisponible() ? 300_000 : sinCartero);

  useEffect(() => {
    if (!user) {
      ultimoRefrescoRef.current = 0; // sin sesión: el próximo login pide todo de cero
      return;
    }

    // Al iniciar sesión pedimos todo. Mientras carga, "user" cambia 2-3 veces en
    // pocos segundos (mismo usuario): con el margen de 5 s no se repite el pedido.
    refrescarSiViejoRef.current(5_000);

    // 🆕 Cuando Control Diario avisa que se completó/cambió una tarea,
    //    refrescamos el globo del menú al toque (sin esperar los 60s).
    const onControlDiarioCambio = () => refrescarPorTemaRef.current(["tareas"]);
    window.addEventListener("control-diario-cambio", onControlDiarioCambio);

    // Al volver a la pestaña: nos ponemos al día (si hace rato que no se pedía).
    const onVisible = () => {
      if (document.visibilityState === "visible") refrescarSiViejoRef.current(respaldoMs(30_000));
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.removeEventListener("control-diario-cambio", onControlDiarioCambio);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [user]);

  // (El manejo de la clase 'dark' se movió a ThemeProvider — ver src/context/ThemeContext.jsx)

  // En mobile, al navegar cerramos el sidebar (para no tapar la pantalla).
  useEffect(() => {
    if (isMobile) setSidebarOpen(false);
  }, [location.pathname, isMobile, setSidebarOpen]);

  useEffect(() => {
    if (!user) return;
    refrescarSiViejoRef.current(respaldoMs(30_000));
  }, [location.pathname, location.search, user]);

  useEffect(() => {
    if (DISABLE_POLL || !user) return;
    const id = setInterval(() => {
      if (document.visibilityState === "hidden") return; // pestaña minimizada: no molestamos al servidor
      refrescarSiViejoRef.current(respaldoMs(60_000));
    }, 60_000);
    return () => clearInterval(id);
  }, [DISABLE_POLL, user]);

  // Controles del menú. La EXCLUSIÓN MUTUA (nunca los dos abiertos) ya está
  //  garantizada dentro del hook useMenuPrefs: abrir uno cierra el otro solo.
  //  Acá solo alias legibles.
  const closeSidebar = () => closeSidebarPref();

  // ========================================================
  // EARLY RETURNS
  // ========================================================

  // 🆕 RUTA PÚBLICA (sin login): el cliente confirma sus cupones de robo.
  // Va ANTES de los checks de loading/user para que /cupon/<token> sea accesible
  // aunque no haya sesión iniciada.
  if (location.pathname.startsWith("/cupon/")) {
    return (
      <Suspense fallback={<CargandoPantalla pantallaCompleta />}>
        <Routes>
          <Route path="/cupon/:token" element={<CuponPublicoPage />} />
        </Routes>
      </Suspense>
    );
  }

  // 🔗 LINK CORTO DEL PORTAL (30/12/2026): /p/K7M2QX9A → busca el token y sigue a /portal/<token>.
  if (location.pathname.startsWith("/p/")) {
    return (
      <Suspense fallback={<CargandoPantalla pantallaCompleta />}>
        <Routes>
          <Route path="/p/:codigo" element={<PortalCodigoPage />} />
        </Routes>
      </Suspense>
    );
  }

  // 🆕 PORTAL DEL ASEGURADO (sin login): el cliente entra por link de WhatsApp.
  if (location.pathname.startsWith("/portal/")) {
    return (
      <Suspense fallback={<CargandoPantalla pantallaCompleta />}>
        <Routes>
          <Route path="/portal/:token" element={<PortalAseguradoPage />} />
        </Routes>
      </Suspense>
    );
  }

  // 🚗 "MI TRÁMITE" (sin login): el cliente sigue su trámite de gestoría y sube papeles.
  if (location.pathname.startsWith("/mi-tramite/")) {
    return (
      <Suspense fallback={<CargandoPantalla pantallaCompleta />}>
        <Routes>
          <Route path="/mi-tramite/:token" element={<MiTramitePage />} />
        </Routes>
      </Suspense>
    );
  }

  // ⚖️ "MI CASO" (sin login): quien tiene un expediente legal ve su estado.
  //    Es la versión standalone del caso — para quien no tiene (o no
  //    necesita) el Portal del Asegurado completo.
  if (location.pathname.startsWith("/mi-caso/")) {
    return (
      <Suspense fallback={<CargandoPantalla pantallaCompleta />}>
        <Routes>
          <Route path="/mi-caso/:token" element={<MiCasoPage />} />
        </Routes>
      </Suspense>
    );
  }

  // 📲 "TUVE UN SINIESTRO" (sin login): /siniestro, /siniestro?of=2 o /siniestro?t=<token del portal>.
  //    Ojo: es /siniestro (singular). La pantalla interna es /siniestros (plural).
  if (location.pathname === "/siniestro" || location.pathname === "/siniestro/") {
    return (
      <Suspense fallback={<CargandoPantalla pantallaCompleta />}>
        <Routes>
          <Route path="/siniestro" element={<AvisoSiniestroPage />} />
        </Routes>
      </Suspense>
    );
  }

  // ⭐ "¿CÓMO LO ATENDIMOS?" (sin login): /opinar?t=<link personal> o /opinar?of=<QR de la oficina>.
  if (location.pathname === "/opinar" || location.pathname === "/opinar/") {
    return (
      <Suspense fallback={<CargandoPantalla pantallaCompleta />}>
        <Routes>
          <Route path="/opinar" element={<OpinarPage />} />
        </Routes>
      </Suspense>
    );
  }

  // 🦉 LOADER DE INGRESO — mientras la app valida la sesión.
  //    Tu LOGO ORIGINAL en un cuadrado con el mismo diseño plano del resto de
  //    la app (sin relieve 3D). Claro/oscuro con los tokens de la app
  //    (surface/card/linea/marca).
  if (loading) {
    return (
      <div className="flex h-[100dvh] w-screen flex-col items-center justify-center gap-6 bg-surface dark:bg-surface-dark transition-colors">
        {/* Cuadrado con el logo horizontal adentro (el logo NO se toca) */}
        <motion.div
          className="flex items-center justify-center rounded-2xl border border-linea dark:border-linea-dark bg-card dark:bg-card-dark px-7 py-6"
          initial={{ scale: 0.9, opacity: 0, y: 10 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <motion.img
            src={marca.logo}
            alt={marca.nombre}
            className="h-14 w-auto sm:h-16"
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>

        <div className="text-[12px] font-medium text-suave dark:text-suave-dark">
          Entrando…
        </div>

        {/* Barra de progreso */}
        <div className="h-2 w-52 overflow-hidden rounded-full border border-linea dark:border-linea-dark bg-card dark:bg-card-dark">
          <motion.div
            className="h-full rounded-full bg-marca"
            initial={{ width: "10%" }}
            animate={{ width: ["10%", "90%", "10%"] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  // ⚖️ ABOGADO: Legales (sus casos) y 🆕 17/11 Siniestros (los reclamos que tiene asignados),
  //    sin menú lateral ni barra de abajo. Arriba, la tira para pasar de uno a otro.
  if (esAbogadoRol) {
    return (
      <>
      {telon}
      <RegistroUso />
      <AbogadoLayout>
        <Suspense fallback={<CargandoPantalla />}>
          <Routes>
            <Route path="/legales/*" element={<LegalesPage />} />
            {!esEscribana && !esGestor && <Route path="/siniestros" element={<SiniestrosPage />} />}
            {!esEscribana && !esGestor && <Route path="/mediaciones" element={<MediacionesPage />} />}
            <Route path="*" element={<InicioAbogado />} />
          </Routes>
        </Suspense>
      </AbogadoLayout>
      </>
    );
  }

  // ====== RENDER DASHBOARD (USUARIO AUTENTICADO) ======
  return (
    <>
      {/* 🎭 Telón de entrada (solo justo después de iniciar sesión) */}
      {telon}
      {/* 📊 Anota qué secciones se usan y cuánto tiempo (lo ve el admin en /uso) */}
      <RegistroUso />

      <div className="flex min-h-[100dvh] overflow-x-hidden bg-surface dark:bg-surface-dark text-titulo dark:text-titulo-dark transition-colors duration-300">
        {/* Sidebar — SIEMPRE montado; se abre/cierra con su lengüeta */}
        <Sidebar
          isOpen={sidebarOpen}
          onClose={closeSidebar}
          onOpen={openSidebar}
          solPendienteAlta={solPendienteAlta}
          solPendienteEnvio={solPendienteEnvio}
          cuponPendientes={cuponPendientes}
          cuponPorVencer7={cuponPorVencer7}
          cuponVencidas={cuponVencidas}
          renovacionesPendientes={renovacionesPendientes}
          bajasPendientes={bajasPendientes}
          siniestrosAbiertos={siniestrosAbiertos}
          serviciosAlertas={serviciosAlertas}
          controlDiarioPendientes={controlDiarioPendientes}
          gestoriaDemorados={gestoriaDemorados}
          legalesAlertas={legalesAlertas}
          whatsappEsperando={whatsappEsperando}
          quejasNuevas={quejasNuevas}
          user={user}
        />

        <motion.div
          className={`flex-1 min-h-[100dvh] min-h-0 min-w-0 flex flex-col transition-all duration-300 ${
            sidebarOpen ? "lg:ml-64" : ""
          }`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <Header
            sidebarOpen={sidebarOpen}
            siniestrosAbiertos={siniestrosAbiertos}
          />

          {/* 📏 Arriba: el alto REAL del header (lo publica Header en --alto-header;
              crece si aparece el aviso rojo de pagos o hay notch).
              📱 Abajo: en celu/tablet la barra de abajo está siempre → lugar para
              ella + la rayita del iPhone. 🖥️ En la compu depende de si está visible. */}
          <motion.main
            className={`flex-1 min-h-0 min-w-0 px-0 sm:px-4 md:px-6 lg:px-8 overflow-y-auto transition-all duration-200 pt-[var(--alto-header,4rem)] pb-[calc(5.5rem+env(safe-area-inset-bottom))] ${
              footerVisible ? "lg:pb-24" : "lg:pb-8"
            }`}
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -30, opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <AnimatePresence mode="wait">
              <Suspense fallback={<CargandoPantalla />}>
              <Routes>
                <Route path="/" element={<HomePage />} />

                {/* 🆕 PANEL DE TAREAS DEL DÍA */}
                <Route path="/tareas" element={<TareasPage />} />

                {/* 🆕 CONTROL DIARIO (tareas fijas con foto) */}
                <Route path="/control-diario" element={<ControlDiarioPage />} />
                <Route path="/ranking" element={<RankingPage />} />
                {/* 🎮 MINIJUEGO (Recreo) */}
                <Route path="/juego" element={<JuegoPage />} />

                <Route path="/clientes" element={<ClientesPage />} />
                <Route path="/clientes/:id" element={<ClienteProfilePage />} />
                {/* 🛠️ El portal de ESE cliente, visto desde adentro: lo mismo
                    que ve él, con los botones de gestión al lado. */}
                <Route path="/clientes/:clienteId/portal" element={<PanelPortalPage />} />
                <Route path="/polizas" element={<PolizasPage />} />
                <Route path="/polizas/renovaciones" element={<RenovacionesPage />} />
                <Route path="/polizas/bajas" element={<BajasPage />} />
                <Route path="/polizas/:id" element={<PolizaDetails />} />
                <Route path="/pagos" element={<PagosPage />} />
                {/* 💬 MENSAJES: la oficina marca lo que mandó; el admin controla */}
                <Route path="/mensajes" element={<MensajesPage />} />
                <Route path="/balanzes" element={<BalanzesPage />} />

                {/* 🚀 RUTA PROTEGIDA: SERVICIOS Y GASTOS FIJOS (Solo Admin) */}
                <Route
                  path="/servicios"
                  element={user.perfil?.rol === 'ADMIN' ? <ServiciosPage /> : <Navigate to="/" replace />}
                />

                <Route path="/siniestros" element={<SiniestrosPage />} />

                {/* 🏛️ MEDIACIONES: la agenda de audiencias (admin y 5 Esquinas, ahí se hacen) */}
                <Route
                  path="/mediaciones"
                  element={veMediaciones(user) ? <MediacionesPage /> : <Navigate to="/" replace />}
                />

                {/* 🚗 «Su auto al día»: los papeles que mandan los clientes, para aprobar (30/12/2026). */}
                <Route path="/papeles-auto" element={<PapelesAutoPage />} />

                {/* ⚖️ LEGALES: hoy, tablero, cargar una denuncia, pedir turno, ficha, abogados… */}
                <Route path="/legales/*" element={<LegalesPage />} />

                {/* 🚗 GESTORÍA: tablero, ficha, nuevo, gestores, entregados y comisiones */}
                <Route path="/gestoria/*" element={veGestoria ? <GestoriaPage /> : <Navigate to="/legales" replace />} />

                <Route path="/cuponeras" element={<CuponerasPage />} />
                <Route path="/estadisticas" element={<EstadisticasPage />} />
                <Route path="/recaudacion" element={<RecaudacionPage />} />

                {/* 🚀 NUEVA RUTA DE COTIZACIONES */}
                <Route path="/cotizaciones" element={<CotizacionesPage />} />

                {/* 📲 WHATSAPP: tiempos de respuesta y clientes esperando (Solo Admin) */}
                <Route
                  path="/whatsapp"
                  element={user.perfil?.rol === 'ADMIN' ? <WhatsAppPage /> : <Navigate to="/" replace />}
                />

                {/* 📊 USO DE LA APP: qué secciones usan más (Solo Admin) */}
                <Route
                  path="/uso"
                  element={user.perfil?.rol === 'ADMIN' ? <UsoAppPage /> : <Navigate to="/" replace />}
                />

                {/* ⭐ ATENCIÓN: quejas de clientes, opiniones, QR y fotos (Solo Admin) */}
                <Route
                  path="/atencion"
                  element={user.perfil?.rol === 'ADMIN' ? <AtencionPage /> : <Navigate to="/" replace />}
                />

                {/* 🚀 RUTA PROTEGIDA PARA ADMIN PANEL */}
                <Route
                  path="/admin"
                  element={user.perfil?.rol === 'ADMIN' ? <AdminPage /> : <Navigate to="/" replace />}
                />

                <Route path="/solicitudes" element={<SolicitudesPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </Suspense>
            </AnimatePresence>
          </motion.main>

          <CierreCajaReminder />
          <AvisoPolizaReactivada />
          <AvisoPedirOpinion />
        </motion.div>
      </div>

      {/* 🚀 FOOTER (barra inferior) — SIEMPRE montado; se muestra/esconde con su
          lengüeta, independiente del sidebar. Ya NO hay una barra de respaldo
          cuando está oculto: apagarla con el toggle lo deja realmente vacío. */}
      <FooterNav
        isVisible={footerVisible}
        onHide={hideFooter}
        onShow={showFooter}
        solPendienteAlta={solPendienteAlta}
        solPendienteEnvio={solPendienteEnvio}
        cuponVencidas={cuponVencidas}
        renovacionesPendientes={renovacionesPendientes}
        bajasPendientes={bajasPendientes}
        siniestrosAbiertos={siniestrosAbiertos}
        serviciosAlertas={serviciosAlertas}
        controlDiarioPendientes={controlDiarioPendientes}
        gestoriaDemorados={gestoriaDemorados}
        legalesAlertas={legalesAlertas}
        whatsappEsperando={whatsappEsperando}
        quejasNuevas={quejasNuevas}
      />
    </>
  );
}

export default App;
