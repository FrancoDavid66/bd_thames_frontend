// src/components/layout/menuData.js
//
// 📚 FUENTE ÚNICA del menú. La usan TANTO el Sidebar COMO el Footer,
//    así los dos muestran exactamente lo mismo (mismos ítems, colores,
//    accesos rápidos y badges). Si mañana agregás una sección, la tocás
//    UNA sola vez acá y aparece en los dos lados.
//
import {
  HiHome, HiUsers, HiDocumentText, HiCurrencyDollar, HiDatabase,
  HiChartBar, HiClipboardList, HiClipboardCheck, HiRefresh,
  HiBan, HiCash, HiReceiptTax,
  HiShieldCheck, HiCog, HiViewGrid, HiStar,
  HiPencilAlt, HiCalculator, HiCamera, HiChatAlt2, HiTruck, HiQuestionMarkCircle, HiEmojiHappy,
  HiLibrary,
} from "react-icons/hi";
// 🎮 Ícono del minijuego (Heroicons v1 no trae un joystick)
import { FaGamepad, FaWhatsapp } from "react-icons/fa";

export const ICON_MAP = {
  home: HiHome, users: HiUsers, doc: HiDocumentText, money: HiCurrencyDollar,
  db: HiDatabase, chart: HiChartBar, clipboard: HiClipboardList,
  star: HiStar, tasks: HiClipboardCheck, refresh: HiRefresh,
  ban: HiBan, cash: HiCash, receipt: HiReceiptTax,
  shield: HiShieldCheck, cog: HiCog, grid: HiViewGrid,
  pencil: HiPencilAlt, calc: HiCalculator, camera: HiCamera, chat: HiChatAlt2,
  game: FaGamepad,
  truck: HiTruck,
  consulta: HiQuestionMarkCircle, // 💬 23/11/2026: «Consultas» (antes «Legales»)
  whatsapp: FaWhatsapp,            // 📲 24/11/2026: panel de WhatsApp (YCloud)
  atencion: HiEmojiHappy,          // ⭐ 25/11/2026: opiniones y quejas de los clientes
  mediacion: HiLibrary,            // 🏛️ 04/12/2026: agenda de mediaciones (se hacen en 5 Esquinas)
};

// 🎨 Color por SECCIÓN — tokens REALES de tu index.css (@theme duo-*).
//    icon = color del ícono/acento · soft = fondo tenue · rail = riel lateral.
export const SECTION_COLORS = {
  principal: { icon: "var(--color-duo-azul)",     soft: "rgba(28,176,246,.10)",  rail: "var(--color-duo-azul)" },
  cartera:   { icon: "var(--color-duo-violeta)",  soft: "rgba(206,130,255,.10)", rail: "var(--color-duo-violeta)" },
  finanzas:  { icon: "var(--color-duo-verde)",    soft: "rgba(88,204,2,.10)",    rail: "var(--color-duo-verde)" },
  admin:     { icon: "var(--color-duo-amarillo)", soft: "rgba(255,200,0,.12)",   rail: "var(--color-duo-amarillo)" },
};

// 🚀 ACCESOS RÁPIDOS (cada uno su color, estilo 3D). ORDEN = orden de aparición.
//    ⭐ "Emisión de póliza" va PRIMERO y marcado como `hero` (más grande/vistoso).
//    Ojo: tu paleta NO tiene naranja → Cotizador usa amarillo (texto oscuro).
export const QUICK_ACTIONS = [
  {
    to: "/solicitudes", label: "Emisión", sub: "Dar de alta una póliza",
    icon: "pencil", bg: "var(--color-duo-violeta)", shadow: "var(--color-duo-violeta-sombra)",
    hero: true, // ⭐ el más destacado
  },
  {
    to: "/pagos", label: "Registrar pago", sub: "Cobrar una cuota",
    icon: "money", bg: "var(--color-duo-verde)", shadow: "var(--color-duo-verde-sombra)",
  },
  {
    to: "/balanzes", label: "Balances", sub: "Caja del día",
    icon: "db", bg: "var(--color-duo-azul)", shadow: "var(--color-duo-azul-sombra)",
  },
  {
    // 🆕 Control Diario agregado a los accesos rápidos.
    //    badgeKey: el Sidebar usa esta etiqueta para pintarle el globo con la
    //    cantidad de tareas pendientes (controlDiarioPendientes).
    to: "/control-diario", label: "Control diario", sub: "Tareas con foto del día",
    icon: "camera", bg: "var(--color-duo-verde)", shadow: "var(--color-duo-verde-sombra)",
    badgeKey: "controlDiario",
  },
  {
    to: "/cotizaciones", label: "Cotizador", sub: "Nueva cotización",
    icon: "calc", bg: "var(--color-duo-amarillo)", shadow: "var(--color-duo-amarillo-sombra)",
    darkText: true, adminOnly: true, // amarillo → texto oscuro; solo admin
  },
  {
    // ⚖️ NUEVO: acceso directo a Siniestros — antes solo se llegaba
    //    abriendo el acordeón "Cartera" (empieza plegado).
    to: "/siniestros", label: "Siniestros", sub: "Cargar un siniestro",
    icon: "doc", bg: "var(--color-duo-rojo)", shadow: "var(--color-duo-rojo-sombra)",
  },
  {
    // 💬 23/11/2026: «Legales» pasó a llamarse «Consultas» y engloba todo lo que pregunta el
    //    cliente: legales, ART, gestoría, escribanía, contratos, consumidor, papeles… (misma ruta /legales).
    to: "/legales", label: "Consultas", sub: "Legales, ART, gestoría, escribanía…",
    icon: "consulta", bg: "var(--color-duo-violeta)", shadow: "var(--color-duo-violeta-sombra)",
    nuevo: "2026-12-07",
  },
];

// 🏗️ Construye los grupos del menú según el rol y los contadores (badges).
//    Es la MISMA lógica que ya tenías en el Sidebar, extraída acá para
//    compartirla con el Footer.
export function buildMenuGroups({
  isAdmin, isVendedor,
  solTotal = 0, renovacionesPendientes = 0, cuponVencidas = 0,
  bajasPendientes = 0, serviciosAlertas = 0, siniestrosAbiertos = 0,
  controlDiarioPendientes = 0,   // 🆕 tareas fijas de hoy sin hacer (badge Control diario)
  gestoriaDemorados = 0,         // 🚗 trámites de gestoría demorados (7 días o más sin moverse)
  veGestoria = true,             // 🚗 26/11/2026: solo el admin (Gestoría se unió a Consultas)
  legalesAlertas = 0,            // ⚖️ casos legales con fecha vencida sin marcar o demorados (30 días)
  whatsappEsperando = 0,         // 💬 clientes que escribieron y esperan respuesta (solo admin)
  quejasNuevas = 0,              // ⭐ quejas de clientes sin leer (solo admin)
  veMediaciones = false,         // 🏛️ agenda de mediaciones: admin y 5 Esquinas (ahí se hacen)
}) {
  if (isVendedor) {
    return [{
      title: "Mi Panel", flat: true, id: "principal",
      items: [
        { to: "/", label: "Inicio", icon: "home" },
        { to: "/polizas", label: "Mis Asegurados", icon: "users" },
        { to: "/comisiones", label: "Mis Comisiones", icon: "money" },
      ],
    }];
  }

  // 🆕 Gestión de Pagos salió de Finanzas: ahora vive en Principal (ver abajo).
  const finanzasItems = [
    { to: "/recaudacion", label: "Recaudación", icon: "cash" },
    { to: "/balanzes", label: "Balances", icon: "db" },
  ];
  if (isAdmin) {
    finanzasItems.push({
      to: "/servicios", label: "Servicios Fijos", icon: "receipt",
      badge: serviciosAlertas, tone: "rojo",
    });
  }

  return [
    {
      // 🆕 INICIO solo, arriba de todo — es la puerta de entrada.
      title: "", flat: true, id: "inicio",
      items: [
        { to: "/", label: "Inicio", icon: "home" },
      ],
    },
    {
      // 🆕 PRINCIPAL: Pólizas, Altas, Gestión de Pagos, Mensajes, Siniestros y Legales.
      //    Tareas del día y Control diario salieron de acá.
      title: "Principal", flat: true, id: "principal",
      items: [
        { to: "/polizas", label: "Pólizas", icon: "doc" },
        { to: "/solicitudes", label: "Altas", icon: "clipboard" },
        { to: "/pagos", label: "Gestión de Pagos", icon: "cash", highlight: "verde" },
        // 💬 Mensajes: reporte de contactos (PDF/Excel) + control de lo que se mandó por WhatsApp.
        //    Lo usan los chicos para mandar los mensajes a mano → lo ven TODOS.
        { to: "/mensajes", label: "Mensajes", icon: "chat" },
        // 📲 WhatsApp (YCloud): panel y chats. Solo admin.
        ...(isAdmin ? [{ to: "/whatsapp", label: "WhatsApp", icon: "whatsapp", badge: whatsappEsperando, tone: "rojo", nuevo: "2026-12-08" }] : []),
        { to: "/siniestros", label: "Siniestros", icon: "doc", badge: siniestrosAbiertos, tone: "rojo" },
        // 🏛️ Mediaciones: la agenda de audiencias (todas se hacen en 5 Esquinas).
        ...(veMediaciones ? [{ to: "/mediaciones", label: "Mediaciones", icon: "mediacion", nuevo: "2026-12-18" }] : []),
        // 💬 Consultas (antes «Legales»): consulta rápida, casos, turnos con el abogado y "Cargar una denuncia"
        //    (badge = vencidas + demorados + para llamar).
        // ✨ nuevo: "AAAA-MM-DD" → brilla con el cartel «NUEVO» hasta esa fecha (o hasta que la persona entra).
        { to: "/legales", label: "Consultas", icon: "consulta", badge: legalesAlertas, tone: "rojo", nuevo: "2026-12-07" },
        // 🚗 Gestoría: trámites del automotor derivados a gestores (badge = demorados).
        // 26/11/2026: la gestoría nueva se carga en Consultas («Gestoría del auto»); esta queda de archivo (solo admin).
        ...(veGestoria ? [{ to: "/gestoria", label: "Gestoría (archivo)", icon: "truck", badge: gestoriaDemorados, tone: "rojo" }] : []),
      ],
    },
    {
      // 🆕 CARTERA: Altas se movió a Principal; Clientes bajó para acá; Inicio subió a su propio grupo.
      title: "Cartera", id: "cartera", icon: "doc",
      items: [
        { to: "/clientes", label: "Clientes", icon: "users" },
        { to: "/ranking", label: "Ranking", icon: "star" },
        { to: "/polizas/renovaciones", label: "Renovaciones", icon: "refresh", badge: renovacionesPendientes, tone: "amarillo" },
        { to: "/cuponeras", label: "Cuponeras", icon: "receipt", badge: cuponVencidas, tone: "rojo" },
        { to: "/polizas/bajas", label: "Bajas", icon: "ban", badge: bajasPendientes, tone: "rojo" },
      ],
    },
    {
      title: "Finanzas", id: "finanzas", icon: "db",
      items: finanzasItems,
    },
    ...(isAdmin ? [{
      title: "Gerencia", id: "admin", icon: "shield",
      items: [
        { to: "/cotizaciones", label: "Cotizador", icon: "receipt" },
        { to: "/estadisticas", label: "Estadísticas", icon: "chart" },
        // 📊 Uso de la app: qué secciones usan más los chicos y cuánto tiempo (02/12/2026).
        { to: "/uso", label: "Uso de la app", icon: "chart", nuevo: "2026-12-12" },
        // ⭐ Atención: quejas de clientes (badge = nuevas), opiniones, QR de cada oficina y fotos.
        { to: "/atencion", label: "Atención", icon: "atencion", badge: quejasNuevas, tone: "rojo", nuevo: "2026-12-09" },
        { to: "/admin", label: "Configuración", icon: "cog" },
      ],
    }] : []),
    {
      // 🎮 RECREO: el minijuego "Siniestro Cero" (auto que esquiva el
      //    tráfico, estilo Road Fighter). Suelto (sin acordeón) para que se
      //    vea a la primera. Los puntos del juego NO suman al ranking de trabajo.
      title: "Recreo", flat: true, id: "recreo",
      items: [
        { to: "/juego", label: "Minijuego", icon: "game" },
      ],
    },
  ];
}

// 📱 TABS SIMPLES del footer (los 5 accesos que van SIEMPRE visibles en la
//    barra inferior, sin abrir el menú). Estilo simple: ícono + texto chico.
//    Cada uno lleva su color de acento (para el ícono cuando está activo).
//    El resto del menú vive en la hoja (botón "Más").
// 📱 LA BARRA DE ABAJO — los 5 accesos de un toque.
//
//    Son los que se usan TODO el día. El resto vive en "Más", que está al
//    lado y no cuesta nada abrir.
//
//    🔄 "Clientes" salió y entró "Pólizas": en el día a día se busca una
//       póliza (por patente, por vencimiento, para renovar) mucho más
//       seguido que una ficha de cliente. Y desde la póliza se llega al
//       cliente en un toque, no al revés.
//
//       Clientes sigue disponible en "Más" → Cartera.
export const FOOTER_TABS = [
  { to: "/",            label: "Inicio",   icon: "home",   color: "var(--color-duo-azul)" },
  { to: "/solicitudes", label: "Emisión",  icon: "pencil", color: "var(--color-duo-violeta)" },
  { to: "/pagos",       label: "Pagos",    icon: "money",  color: "var(--color-duo-verde)" },
  { to: "/balanzes",    label: "Balances", icon: "db",     color: "var(--color-duo-azul)" },
  { to: "/polizas",     label: "Pólizas",  icon: "doc",    color: "var(--color-duo-violeta)" },
];