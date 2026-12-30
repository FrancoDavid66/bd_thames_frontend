// src/pages/PortalAseguradoPage.jsx
//
// 📱 PORTAL DEL ASEGURADO — público, sin login.
//    El cliente entra por el link único que recibe por WhatsApp:
//    /#/portal/<token>
//
// ── CÓMO ESTÁ ARMADO ────────────────────────────────────────────────────
// 4 pestañas, como una app de banco:
//   🏠 Inicio   → el total a pagar arriba y la lista de seguros
//   💳 Pagos    → los cupones; al tocar uno se elige la forma de pago
//   🛡️ Seguros  → detalle de cada póliza: qué cubre, suma asegurada, papeles
//   📄 Papeles  → documentos y contacto
//
// 👁️ ES SOLO LECTURA. El cliente no marca nada como pagado: paga afuera y
//    manda el comprobante por WhatsApp. La oficina lo sube.
//
// 🔑 PORTAL ÚNICO (Franco 14/10/2026: "lo ideal sería unificar todo, porque si no
//    tienen ningún auto asegurado pueden ver sus trámites o sus reclamos jurídicos"):
//    el mismo link muestra, debajo de los seguros:
//      🚨 Tus siniestros  → en qué paso está (con una barrita). 🆕 16/10: al tocarlo se abre
//                           el detalle «Gestión de su siniestro» (SiniestroDetalle.jsx)
//      📂 Tus trámites    → cómo va el trámite de gestoría (abre «Mi trámite»)
//      ⚖️ Tus casos legales → abre «Mi caso»
//    Sin seguros con cuponera pero con algo de eso, entra igual a una pantalla simple.

import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import "../styles/portal.css";

// 🅣 Logo del pie: el vertical, a 64px. Uno por tema — sobre fondo claro va
//    el rojo con texto negro, sobre oscuro el rojo con texto blanco. Con uno
//    solo, en alguno de los dos temas el texto desaparece.
import logoPieClaro from "../assets/logos/vert-rojo-negro-sm.webp";
import logoPieOscuro from "../assets/logos/vert-rojo-blanco-sm.webp";

// 🏷️ MARCA (02/11/2026): el portal se viste con la marca de la OFICINA DEL
//    CLIENTE. Cliente de la oficina Malvinas → portal verde con la balanza,
//    "Pagarnos a Malvinas", etc. Cualquier otro → THAMES, igual que siempre.
//    No importa quién tenga la sesión abierta en esa compu: manda la oficina.
import { useMarca, useForzarMarca } from "../marca/MarcaContext";
import { THAMES, marcaDeTextos } from "../marca/marcas";
import { LogoVerticalMarca } from "../marca/LogoMarca";

import PortalHeader from "../components/portal/PortalHeader";
import TabsPortal from "../components/portal/TabsPortal";
import ListaCupones from "../components/portal/ListaCupones";
import Papeles, { nombreLindoDoc } from "../components/portal/Papeles";
import VisorDocumento from "../components/portal/VisorDocumento";
import SiniestroDetalle from "../components/portal/SiniestroDetalle";
// 🎁 "Mi perfil" + Club Thames (28/10/2026)
import MiPerfil from "../components/portal/MiPerfil";
import AutoAlDia, { TarjetaAutoAlDia } from "../components/portal/AutoAlDia"; // 🚗 30/12/2026
import TraeUnAmigo, { BienvenidaAmigo } from "../components/portal/TraeUnAmigo"; // 🤝 30/12/2026
import BienvenidaClub from "../components/portal/BienvenidaClub";
import { Seccion, Lista, Fila, Chip, Vacio } from "../components/portal/Lista";
import { IconAlerta, IconTick, IconAbajo, IconReloj } from "../components/portal/Iconos";
import Icono3D, { Icono3DTipo } from "../components/portal/Icono3D"; // 🎨 30/12/2026: íconos 3D
import {
  money, fmt, fmtLargo, situacionPago, contarVencidos, deudaTotal, hayDeudaSinPrecio,
  proximoPago, tituloSeguros, nombreBien, tipoIcono, waLink, capitalizar, pagosDe,
} from "../components/portal/utils";

// El portal vive FUERA de /api/ → se arma la base sin ese sufijo.
const API_ORIGIN = String(
  import.meta.env.VITE_API_BASE ||
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" ? window.location.origin : "")
).trim().replace(/\/+$/g, "").replace(/\/api$/i, "");
const PORTAL_BASE = `${API_ORIGIN}/public/portal`;

export default function PortalAseguradoPage() {
  const { token } = useParams();

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  const [tab, setTab] = useState("seguros");   // "seguros" es ahora la principal
  const [polizaAbierta, setPolizaAbierta] = useState(null);
  const [filtroPagos, setFiltroPagos] = useState(null);
  const [verDoc, setVerDoc] = useState(null);
  const [siniestroAbierto, setSiniestroAbierto] = useState(null); // 🚨 id del siniestro abierto
  const [autoAbierto, setAutoAbierto] = useState(null); // 🚗 póliza de «Su auto al día» abierta
  const [importesVisibles, setImportesVisibles] = useState(true);
  const [verCobertura, setVerCobertura] = useState(false);
  const [tema, setTema] = useState(null); // null = oscuro (el de arranque)

  /* ── Cargar los datos ──
     `recargar` sube al subir un comprobante: así el cupón pasa a "Reportado"
     y el cliente lo ve enseguida, sin refrescar la página. */
  const [recargar, setRecargar] = useState(0);

  useEffect(() => {
    let vivo = true;
    (async () => {
      setCargando(true);
      setError("");
      try {
        const res = await fetch(`${PORTAL_BASE}/${token}/`);
        if (!res.ok) {
          throw new Error(
            res.status === 404
              ? "Este link no es válido o ya venció."
              : "No pudimos cargar tus datos."
          );
        }
        const json = await res.json();
        if (vivo) setData(json);
      } catch (e) {
        if (vivo) setError(e.message || "Ocurrió un error.");
      } finally {
        if (vivo) setCargando(false);
      }
    })();
    return () => { vivo = false; };
  }, [token, recargar]);

  /* ── Modo oscuro: sigue al sistema salvo que el cliente lo cambie ── */
  /* ☀️ Arranca en CLARO.
     El momento crítico del portal es cuando el cliente está PARADO EN LA CAJA
     de Rapipago mostrándole el cupón al cajero: puede haber sol, luz de
     local, reflejos. En oscuro esa pantalla se ve peor, y es justo cuando más
     importa.
     El resto del tiempo lo abre desde casa, donde da igual. El que prefiere
     oscuro lo cambia desde el pie. */
  const temaActivo = tema === "oscuro" ? "oscuro" : "claro";

  /* 📱 La barra del navegador del celu (y los scrollbars) del color del
     portal — no del tema de la app de la oficina (ThemeContext no la toca en
     /portal/). Claro = el gris del fondo; oscuro = casi negro. */
  useEffect(() => {
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    root.style.colorScheme = temaActivo === "oscuro" ? "dark" : "light";
    if (meta) meta.setAttribute("content", temaActivo === "oscuro" ? "#0E0E11" : "#F2F3F5");
  }, [temaActivo]);

  /* 🌓 El cambio de tema, con transición.
     Los colores viven en variables CSS y las variables NO transicionan solas
     en cascada. La solución: poner una clase JUSTO durante el cambio y
     sacarla a los 340ms.

     ¿Por qué no dejarla siempre? Porque `transition` en todos los elementos
     obliga al navegador a vigilar cada uno en cada cuadro. Durante 340ms no
     se nota; permanente, sí — sobre todo al scrollear. */
  const cambiarTema = () => {
    const nuevo = temaActivo === "oscuro" ? "claro" : "oscuro";
    const raiz = document.querySelector(".portal");
    if (raiz) {
      raiz.classList.add("portal-cambiando");
      setTimeout(() => raiz.classList.remove("portal-cambiando"), 340);
    }
    setTema(nuevo);
  };

  const cliente = data?.cliente || {};
  // El token viaja adentro de cada póliza: FormasPago lo necesita para armar
  // la URL del endpoint del comprobante.
  const polizas = useMemo(
    () => (data?.polizas || []).map((p) => ({ ...p, __token: token })),
    [data, token]
  );
  // ⚖️ Sus casos legales (si tiene). Un cliente puede tener solo eso, sin
  //    ningún seguro: igual entra y ve sus casos (ver más abajo).
  const casosLegales = data?.casos_legales || [];
  // 🔑 Portal único: sus siniestros y sus trámites de gestoría (si tiene).
  const siniestros = data?.siniestros || [];
  const tramites = data?.tramites || [];
  // 🛡️ 18/11: la ficha de sus seguros sin cuponera (NRE), sin plata. Prueba con los
  //    clientes que tienen un reclamo con el abogado (ver clientes/ficha_seguro.py).
  const fichas = data?.seguros_ficha || [];
  const hayOtros = casosLegales.length + siniestros.length + tramites.length + fichas.length > 0;

  // 🏷️ ¿De qué marca es este cliente? La de la oficina de lo primero que
  //    tenga: sus pólizas, después sus casos, siniestros y trámites.
  //    Ej: póliza de "Malvinas" → MALVINAS · póliza de "Axion" → THAMES.
  const marcaPortal = useMemo(() => {
    if (!data) return null;
    const oficinas = [
      ...(data.polizas || []).map((p) => p?.oficina_nombre),
      ...(data.casos_legales || []).map((c) => c?.oficina_nombre),
      ...(data.siniestros || []).map((x) => x?.oficina_nombre),
      ...(data.tramites || []).map((t) => t?.oficina_nombre || t?.oficina?.nombre),
    ].filter(Boolean);
    if (!oficinas.length) return null;
    return marcaDeTextos(oficinas[0]) || THAMES;
  }, [data]);
  useForzarMarca(marcaPortal);
  const marca = useMarca();
  const esThames = marca.id === THAMES.id;
  // En la base los nombres van en MAYÚSCULAS. En pantalla gritan, así que se
  // normalizan solo para mostrar.
  // 👋 16/10: el servidor manda el nombre en orden aunque la ficha esté al revés
  //    ("rimoli" / "dennis daniel" → "Dennis Daniel Rimoli", y "Hola, Dennis").
  const nombreCliente = capitalizar(cliente.nombre_mostrar || cliente.nombre_completo || cliente.nombre || "");

  const vencidos = useMemo(() => contarVencidos(polizas), [polizas]);
  const deuda = useMemo(() => deudaTotal(polizas), [polizas]);
  const prox = useMemo(() => proximoPago(polizas), [polizas]);

  // 🙈 ¿Quedó algo por pagar cuyo importe no se puede mostrar?
  //    Sin esto, un cliente de NRE con RC y una cuota vencida veía "No tenés
  //    pagos pendientes": el total daba 0 porque esa póliza no suma.
  //    Callar el monto es una cosa; callar la deuda sería otra.
  //
  // 🐛 EL BUG QUE ARREGLA — "Rendered more hooks than during the previous render"
  //
  //    Este `useMemo` estaba MÁS ABAJO, después de los dos `return` de
  //    "cargando" y "error". Se usa recién en `resumen`, así que ahí parecía
  //    su lugar natural. Pero los hooks no se pueden mover de lugar.
  //
  //      1er render → cargando = true  → sale por el return → 11 hooks
  //      2do render → llegó la data    → sigue de largo     → 12 hooks 💥
  //
  //    React lleva la cuenta de los hooks como una lista del súper numerada:
  //    siempre el mismo orden y la misma cantidad. Si en el segundo render
  //    aparece un ítem 12 que antes no estaba, se pierde y corta.
  //
  //    Por eso el portal reventaba JUSTO cuando los datos cargaban bien:
  //    mientras estaba cargando o daba error, nunca llegaba hasta acá.
  //
  //    🔒 REGLA: TODO hook (useState / useEffect / useMemo / useCallback) va
  //       ARRIBA DE TODO, antes del primer `return`. Sin excepciones.
  const deudaOculta = useMemo(() => hayDeudaSinPrecio(polizas), [polizas]);

  /* 🚨 Los autos que TIENEN a quién llamar.
     El backend manda `asistencia: null` cuando esa compañía no tiene grúa
     cargada (NRE). Si la lista queda vacía, la pestaña no se muestra: un
     botón que no llama a ningún lado es peor que no tenerlo.

     ⚠️ VA ACÁ ARRIBA, con los otros `useMemo`, NO más abajo. Todos los hooks
        tienen que correr siempre, antes del primer `return`. */
  const conGrua = useMemo(() => polizas.filter((p) => p?.asistencia), [polizas]);

  // La póliza que se está mirando (o la única, si hay una sola).
  const detalle = useMemo(() => {
    if (polizaAbierta) return polizas.find((p) => p.id === polizaAbierta) || null;
    return null;
  }, [polizaAbierta, polizas]);

  /* ══════════════ 🧭 NAVEGACIÓN ══════════════
   *
   * 🐛 LO QUE ESTABA MAL
   *
   *    El portal simulaba la navegación con variables y aparte le mentía al
   *    navegador con `pushState` vacíos. Dos historiales que no se hablaban:
   *    el que el cliente ve y el que el navegador guarda. Como poner marcas
   *    en un mapa y caminar por otro.
   *
   *    Consecuencias reales:
   *      · El visor de documentos NO se cerraba con "atrás": el PDF quedaba
   *        arriba mientras la pantalla de abajo se movía sola.
   *      · No se podía SALIR nunca. Cada "atrás" consumía una entrada y
   *        reponía otra: saldo cero, para siempre. El cliente entraba desde
   *        WhatsApp y tenía que cerrar la pestaña para volver.
   *      · "Atrás" siempre tiraba a la lista de seguros, aunque vinieras de
   *        otro lado.
   *      · No existía "adelante": la URL nunca cambiaba.
   *
   * ✅ CÓMO FUNCIONA AHORA
   *
   *    Cada pantalla se guarda ADENTRO del historial del navegador
   *    (`history.state.portalVista`). Una entrada por pantalla, ni una de
   *    más. El navegador ya sabe apilar y desapilar: no hay que enseñarle.
   *
   *    Con eso salen gratis las tres cosas:
   *      · atrás     → el navegador devuelve la vista anterior
   *      · adelante  → devuelve la siguiente (antes no existía)
   *      · salir     → cuando se acaban las nuestras, se va del portal
   *
   *    Es dejar que el navegador lleve la libreta en vez de llevar una
   *    propia a escondidas.
   */

  /* ⬆️ Al cambiar de pantalla, arriba de todo.
     Se prueban los TRES contenedores porque el scroll puede vivir en la
     ventana o en `.portal-frame` según el tema y el navegador. Antes solo se
     hacía `window.scrollTo(0,0)`: si el que scrollea es el frame, esa línea
     no hacía nada y cada pantalla abría a media altura. */
  const irArriba = () => {
    try { window.scrollTo(0, 0); } catch { /* nada */ }
    try { document.querySelector(".portal-frame")?.scrollTo?.(0, 0); } catch { /* nada */ }
    try { if (document.scrollingElement) document.scrollingElement.scrollTop = 0; } catch { /* nada */ }
  };

  const VISTA_RAIZ = { tab: "seguros", poliza: null, filtro: null, doc: null, siniestro: null, auto: null };

  const aplicarVista = (v) => {
    const x = v || VISTA_RAIZ;
    setTab(x.tab || "seguros");
    setPolizaAbierta(x.poliza ?? null);
    setFiltroPagos(x.filtro ?? null);
    setVerDoc(x.doc ?? null);
    setSiniestroAbierto(x.siniestro ?? null);
    setAutoAbierto(x.auto ?? null);
  };

  /* Ir a una pantalla nueva. Lo que no se pasa se hereda de la actual. */
  const navegar = (cambios) => {
    const v = {
      tab, poliza: polizaAbierta, filtro: filtroPagos, doc: verDoc, siniestro: siniestroAbierto, auto: autoAbierto,
      ...cambios,
    };
    try {
      // Se CONSERVA lo que ya había en `history.state` (React Router guarda
      // lo suyo ahí). Pisarlo le rompería su propio historial.
      window.history.pushState(
        { ...(window.history.state || {}), portalVista: v },
        "",
        window.location.href
      );
    } catch { /* file:// lo bloquea */ }
    aplicarVista(v);
    irArriba();
  };

  /* Atrás = el atrás DE VERDAD. El flechita del header y el botón del
     teléfono hacen exactamente lo mismo, así no hay dos comportamientos
     distintos para la misma intención. */
  const atras = () => {
    try { window.history.back(); } catch { aplicarVista(VISTA_RAIZ); }
  };

  const irA = (t) => navegar({ tab: t, poliza: null, filtro: null, doc: null });

  const abrirPoliza = (p) => {
    setVerCobertura(false);
    navegar({ tab: "seguros", poliza: p.id, filtro: null, doc: null });
  };

  const verPagosDe = (id) => navegar({ tab: "pagos", poliza: null, filtro: id, doc: null });

  /* 📄 Abrir un documento TAMBIÉN es navegar. Por eso entra al historial:
     es lo que hace que "atrás" lo cierre en vez de dejarlo colgado arriba. */
  const abrirDoc = (d) => navegar({ doc: d });

  /* 🚨 Abrir el detalle de un siniestro también es navegar: "atrás" lo cierra. */
  const abrirSiniestro = (s) => navegar({ siniestro: s.id });

  /* 🚗 «Su auto al día» también es navegar: "atrás" la cierra. */
  const abrirAuto = (a) => navegar({ auto: a.poliza_id });

  useEffect(() => {
    // La entrada actual pasa a ser la raíz del portal. Es `replaceState`, no
    // `pushState`: marcar dónde estamos parados no debe agregar un paso.
    try {
      window.history.replaceState(
        { ...(window.history.state || {}), portalVista: VISTA_RAIZ },
        "",
        window.location.href
      );
    } catch { /* nada */ }

    const onPop = (e) => {
      aplicarVista(e?.state?.portalVista);
      irArriba();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Estados de carga y error ── */
  /* ⏳ CARGANDO: el esqueleto de la pantalla, no una ruedita.
     Se siente más rápido porque muestra la FORMA de lo que viene: el cliente
     ya sabe dónde va a estar el total y dónde la lista. Una ruedita solo dice
     "esperá" sin decir qué. */
  if (cargando) {
    return (
      <div className="portal" data-tema={temaActivo} data-marca={marca.id}>
        <div className="portal-frame">
          <div style={{ padding: "calc(14px + env(safe-area-inset-top)) 18px 0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 18 }}>
              <div className="portal-skeleton" style={{ height: 20, width: 130 }} />
              <div className="portal-skeleton" style={{ height: 32, width: 72, borderRadius: 10 }} />
            </div>
            <div className="portal-skeleton" style={{ height: 152, borderRadius: 20 }} />
          </div>
          <div style={{ padding: "26px 20px 12px" }}>
            <div className="portal-skeleton" style={{ height: 11, width: 90 }} />
          </div>
          <div style={{ margin: "0 15px", borderRadius: 16, overflow: "hidden" }}>
            {[0, 1, 2].map((n) => (
              <div
                key={n}
                className="portal-skeleton"
                style={{ height: 70, borderRadius: 0, marginBottom: n < 2 ? 1 : 0 }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || (!polizas.length && !hayOtros)) {
    return (
      <div className="portal" data-tema={temaActivo} data-marca={marca.id}>
        <div
          className="portal-frame"
          style={{ display: "grid", placeItems: "center", minHeight: "100dvh", padding: 28, textAlign: "center" }}
        >
          <div>
            {esThames ? (
              <img
                src={logoPieClaro}
                alt={marca.estudio}
                style={{ height: 60, width: "auto", opacity: 0.7, margin: "0 auto 24px", display: "block" }}
              />
            ) : (
              <LogoVerticalMarca marca={marca} alto={60} conLema={false} style={{ opacity: 0.8, margin: "0 auto 24px" }} />
            )}
            <div
              style={{
                height: 56, width: 56, borderRadius: "50%", background: "var(--al-bg)",
                color: "var(--al)", display: "grid", placeItems: "center", margin: "0 auto 14px",
              }}
            >
              <Icono3D nombre="alerta" size={32} />
            </div>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 8px" }}>
              {error ? "No pudimos abrir tu portal" : "No hay nada para mostrar"}
            </h1>
            <p style={{ fontSize: 14, color: "var(--t2)", lineHeight: 1.6, margin: 0, maxWidth: 300 }}>
              {error || "En este momento no hay nada para mostrar."}
              <br />Si creés que es un error, escribinos.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 🚨 El siniestro que se está mirando (si hay uno abierto).
  const siniestroVer = siniestroAbierto != null ? siniestros.find((x) => x.id === siniestroAbierto) || null : null;
  const detalleSiniestro = siniestroVer ? (
    <SiniestroDetalle s={siniestroVer} nombreCliente={nombreCliente} onCerrar={atras} />
  ) : null;

  // 🚗 «Su auto al día»: los autos NRE de la prueba (5 Esquinas y Km 39).
  const autosAlDia = data?.auto_al_dia || [];
  const autoVer = autoAbierto != null ? autosAlDia.find((a) => a.poliza_id === autoAbierto) || null : null;
  const pantallaAuto = autoVer ? (
    <AutoAlDia
      auto={autoVer}
      portalBase={PORTAL_BASE}
      token={token}
      fotosAuto={data?.fotos_auto || []}
      waOficina={(polizas.find((p) => p.id === autoVer.poliza_id) || polizas[0] || {}).oficina_whatsapp}
      nombreCliente={nombreCliente}
      onCerrar={atras}
      onActualizado={(j) => setData((d) => ({ ...d, ...j }))}
    />
  ) : null;

  // 🔑 Sin seguros con cuponera pero con siniestros, trámites o casos legales:
  //    una pantalla simple con lo suyo (los pagos, la grúa y los papeles del
  //    seguro no tienen nada que mostrar).
  if (!polizas.length) {
    const primerNombre = cliente.nombre_pila || capitalizar(cliente.nombre || "").split(" ")[0] || nombreCliente.split(" ")[0];
    return (
      <div className="portal" data-tema={temaActivo} data-marca={marca.id}>
        <div className="portal-frame" style={{ minHeight: "100dvh", paddingBottom: 40 }}>
          <div style={{ padding: "40px 24px 4px", textAlign: "center" }}>
            {esThames ? (
              <img
                src={temaActivo === "oscuro" ? logoPieOscuro : logoPieClaro}
                alt={marca.estudio}
                style={{ height: 56, width: "auto", opacity: 0.9, margin: "0 auto 20px", display: "block" }}
              />
            ) : (
              <LogoVerticalMarca marca={marca} alto={56} oscuro={temaActivo === "oscuro"} style={{ margin: "0 auto 20px" }} />
            )}
            <h1 style={{ fontSize: 21, fontWeight: 700, margin: "0 0 6px" }}>
              {primerNombre ? `Hola, ${primerNombre}` : "Hola"}
            </h1>
            <p style={{ fontSize: 14, color: "var(--t2)", lineHeight: 1.5, margin: 0 }}>
              Tocá cada uno para ver cómo va.
            </p>
          </div>
          <OtrasCosas
            fichas={fichas}
            siniestros={siniestros}
            tramites={tramites}
            casosLegales={casosLegales}
            nombreCliente={nombreCliente}
            onAbrirSiniestro={abrirSiniestro}
            onVerDoc={abrirDoc}
          />
        </div>
        {detalleSiniestro}
        {verDoc ? <VisorDocumento doc={verDoc} onCerrar={atras} /> : null}
      </div>
    );
  }

  /* ── Título del header según dónde esté ── */
  // El título cambia al navegar. La clase `portal-titulo` le hace un fade
  // corto para que no salte de golpe (ver portal.css).
  // En la pestaña principal ("seguros" sin póliza abierta) va el nombre del
  // cliente con el saludo, como antes hacía Inicio.
  const esPrincipal = tab === "seguros" && !polizaAbierta;

  const titulo =
    esPrincipal ? nombreCliente
    : tab === "pagos" ? "Tus pagos"
    : tab === "grua" ? "Grúa"
    : tab === "papeles" ? "Tus papeles"
    : tab === "perfil" ? "Mi perfil"
    : detalle ? nombreBien(detalle)
    : tituloSeguros(polizas.length);

  const subtitulo = detalle
    ? [detalle.patente, detalle.anio].filter(Boolean).join(" · ")
    : null;

  const resumen =
    !esPrincipal ? null
    : deuda > 0
      ? { tipo: "deuda", label: "Total a pagar", monto: deuda,
          sub: `${vencidos} pago${vencidos > 1 ? "s" : ""} vencido${vencidos > 1 ? "s" : ""}` }
    : deudaOculta
      ? { tipo: "deuda", label: "Tenés un pago pendiente", monto: 0,
          textoGrande: "Consultanos",
          sub: "Escribinos y te pasamos el importe" }
    : prox
      ? { tipo: "proximo", label: "Próximo pago",
          monto: prox.sit.monto,
          textoGrande: prox.sit.sinPrecio ? "Consultanos" : null,
          sub: `${nombreBien(prox.poliza)} · ${fmtLargo(prox.sit.fecha)}` }
      : { tipo: "al_dia", label: "Tu situación", monto: 0, sub: "No tenés pagos pendientes" };

  return (
    <div className="portal" data-tema={temaActivo} data-marca={marca.id}>
      <div className="portal-frame">
        <PortalHeader
          cliente={cliente}
          titulo={titulo}
          subtitulo={subtitulo}
          mostrarSaludo={esPrincipal}
          mostrarAtras={!!polizaAbierta || filtroPagos !== null}
          onAtras={atras}
          resumen={resumen}
          importesVisibles={importesVisibles}
          onToggleImportes={() => setImportesVisibles((v) => !v)}
          onIrPagos={() => irA("pagos")}
          waAyuda={waLink(polizas[0]?.oficina_whatsapp, `Hola, soy ${nombreCliente}.`)}
          tema={temaActivo}
          onCambiarTema={cambiarTema}
        />

        {/* ══════════ 💳 PAGOS ══════════ */}
        {tab === "pagos" ? (
          <div className="portal-pant">
            {filtroPagos !== null ? (
              <div
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: 12, background: "var(--m-soft)", padding: "13px 20px",
                  fontSize: 13.5, fontWeight: 600, color: "var(--m)",
                }}
              >
                <span>{nombreBien(polizas.find((p) => p.id === filtroPagos) || {})}</span>
                <button
                  onClick={() => navegar({ filtro: null })}
                  style={{
                    background: "none", border: "none", fontSize: 13.5, fontWeight: 600,
                    cursor: "pointer", fontFamily: "inherit", color: "var(--m)", flexShrink: 0,
                  }}
                >
                  Ver todos
                </button>
              </div>
            ) : null}

            {polizas
              // 🏢 29/12/2026: también las NRE (sin cupones): sus cuotas con la fecha de pago (ver pagosDe).
              .filter((p) => pagosDe(p).length)
              .filter((p) => filtroPagos === null || p.id === filtroPagos)
              .map((p) => (
                <div key={p.id}>
                  <Seccion>{nombreBien(p)}</Seccion>
                  <ListaCupones
                    poliza={p}
                    cupones={pagosDe(p)}
                    onVerCuponera={(url, nombre) => abrirDoc({ url, nombre: nombre || "Tu cuponera" })}
                    onComprobanteSubido={() => setRecargar((n) => n + 1)}
                  />
                </div>
              ))}

            <p style={{ fontSize: 13, color: "var(--t2)", lineHeight: 1.6, textAlign: "center", padding: "22px 28px 0" }}>
              Después de pagar, envianos el comprobante para que lo registremos en tu cuenta.
            </p>
          </div>
        ) : null}

        {/* ══════════ 🛡️ SEGUROS ══════════ */}
        {tab === "seguros" ? (
          <div className="portal-pant">
          {detalle ? (
            <DetallePoliza
              p={detalle}
              verCobertura={verCobertura}
              onToggleCobertura={() => setVerCobertura((v) => !v)}
              onVerPagos={() => verPagosDe(detalle.id)}
              onVerDoc={abrirDoc}
              nombreCliente={nombreCliente}
            />
          ) : (
            <>
              {/* Sin título de sección: el header ya dice "Hola Jorge" y
                  abajo hay una lista de seguros. Nadie se pregunta qué es.
                  Eran 37px de alto para no decir nada. */}
              <div style={{ height: 14 }} />

              {/* 🎁 Vino recomendado por un amigo: sus $2.000 en la primera cuota. */}
              <BienvenidaAmigo bienvenida={data?.bienvenida_amigo} />

              {/* 🚗 «Su auto al día»: invitación mientras le falten papeles. */}
              {autosAlDia.filter((a) => !a.descuento_activo).map((a) => (
                <TarjetaAutoAlDia key={a.poliza_id} auto={a} onAbrir={() => abrirAuto(a)} compacta />
              ))}

              {/* 🎁 Club Thames: invitación a completar el perfil (solo piloto). */}
              {data?.club?.activo && data?.perfil && !data.perfil.completo ? (
                <button
                  type="button"
                  onClick={() => irA("perfil")}
                  style={{
                    margin: "0 16px 12px", width: "calc(100% - 32px)", textAlign: "left",
                    background: "var(--card)", border: "var(--lista-borde)", borderRadius: 18,
                    boxShadow: "var(--lista-sombra)", padding: "14px 16px", display: "flex",
                    gap: 14, alignItems: "center", cursor: "pointer", fontFamily: "inherit",
                    color: "var(--t1)",
                  }}
                >
                  <span
                    style={{
                      width: 46, height: 46, borderRadius: "50%", flexShrink: 0,
                      background: `conic-gradient(var(--m) 0 ${data.perfil.porcentaje}%, var(--div) ${data.perfil.porcentaje}% 100%)`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}
                  >
                    <span
                      style={{
                        width: 36, height: 36, borderRadius: "50%", background: "var(--card)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 11.5, fontWeight: 800, color: "var(--m)",
                      }}
                    >
                      {data.perfil.porcentaje}%
                    </span>
                  </span>
                  <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>
                      Completá tu perfil y ganá ${Number(data.club.premio_perfil || 0).toLocaleString("es-AR")}
                    </span>
                    <span style={{ fontSize: 13, color: "var(--t2)" }}>
                      Te falta: {data.perfil.faltan.join(", ").toLowerCase()}
                    </span>
                  </span>
                </button>
              ) : null}

              <Lista>
                {polizas.map((p) => (
                  <FilaSeguro key={p.id} poliza={p} onClick={() => abrirPoliza(p)} />
                ))}
              </Lista>

              {/* 🤝 Club Thames · «Invitá a un amigo» (30/12/2026: Franco lo quiere en el inicio). */}
              <TraeUnAmigo club={data?.club} nombreCliente={nombreCliente} />

              {/* 🔑 Sus otros seguros (ficha), siniestros, trámites y casos legales (si tiene). */}
              <OtrasCosas
                fichas={fichas}
                fichasSonOtros
                onVerDoc={abrirDoc}
                siniestros={siniestros}
                tramites={tramites}
                casosLegales={casosLegales}
                nombreCliente={nombreCliente}
                onAbrirSiniestro={abrirSiniestro}
              />

              {/* 📲 23/11/2026: «¿Tuviste un siniestro?» → el formulario, ya sabiendo quién es
                  (saluda por el nombre y muestra sus autos). Ver pages/AvisoSiniestroPage.jsx. */}
              <a
                href={`#/siniestro?t=${encodeURIComponent(token || "")}`}
                style={{
                  margin: "16px 16px 0", width: "calc(100% - 32px)", textAlign: "left", textDecoration: "none",
                  background: "var(--card)", border: "var(--lista-borde)", borderRadius: 18,
                  boxShadow: "var(--lista-sombra)", padding: "14px 16px", display: "flex",
                  gap: 14, alignItems: "center", fontFamily: "inherit", color: "var(--t1)",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 46, height: 46, borderRadius: 14, flexShrink: 0, display: "flex",
                    alignItems: "center", justifyContent: "center",
                    background: "color-mix(in srgb, var(--m) 10%, transparent)",
                  }}
                >
                  <Icono3D nombre="siniestro" size={32} />
                </span>
                <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>¿Tuviste un siniestro?</span>
                  <span style={{ fontSize: 13, color: "var(--t2)" }}>Avisanos acá en 2 minutos: choque, robo o lo que sea.</span>
                </span>
                <span aria-hidden="true" style={{ fontSize: 20, color: "var(--t3)" }}>›</span>
              </a>
            </>
          )}
          </div>
        ) : null}

        {/* ══════════ 🚨 GRÚA ══════════ */}
        {tab === "grua" ? (
          <div className="portal-pant">
            <PantallaGrua polizas={conGrua} />
          </div>
        ) : null}

        {/* ══════════ 🎁 MI PERFIL (+ Club Thames) ══════════ */}
        {tab === "perfil" ? (
          <div className="portal-pant">
            {autosAlDia.length ? (
              <div style={{ padding: "14px 16px 0", display: "flex", flexDirection: "column", gap: 10 }}>
                {autosAlDia.map((a) => (
                  <TarjetaAutoAlDia key={a.poliza_id} auto={a} onAbrir={() => abrirAuto(a)} />
                ))}
              </div>
            ) : null}
            <MiPerfil
              portalBase={PORTAL_BASE}
              token={token}
              perfil={data?.perfil}
              club={data?.club}
              fotosAuto={data?.fotos_auto || []}
              onActualizado={(j) => setData((d) => ({ ...d, ...j }))}
            />
          </div>
        ) : null}

        {/* ══════════ 📄 PAPELES ══════════ */}
        {tab === "papeles" ? (
          <div className="portal-pant">
            <Papeles polizas={polizas} onVerDoc={abrirDoc} nombreCliente={nombreCliente} />
          </div>
        ) : null}

        <div
          style={{
            display: "flex", flexDirection: "column", alignItems: "center",
            gap: 12, padding: "34px 20px 16px",
          }}
        >
          {esThames ? (
            <img
              src={temaActivo === "oscuro" ? logoPieOscuro : logoPieClaro}
              alt={marca.estudio}
              style={{ height: 64, width: "auto", display: "block", opacity: 0.9 }}
            />
          ) : (
            <LogoVerticalMarca marca={marca} alto={64} oscuro={temaActivo === "oscuro"} />
          )}
          <p style={{ textAlign: "center", fontSize: 12, color: "var(--t3)", margin: 0, letterSpacing: ".02em" }}>
            Estamos para ayudarte
          </p>
        </div>
      </div>

      <TabsPortal
        activa={tab}
        onChange={irA}
        vencidos={vencidos}
        totalSeguros={polizas.length}
        mostrarGrua={conGrua.length > 0}
        perfilIncompleto={!!data?.perfil && !data.perfil.completo}
      />

      {/* 🎁 Bienvenida al Club: una sola vez, solo en la oficina piloto. */}
      <BienvenidaClub
        token={token}
        club={data?.club}
        perfil={data?.perfil}
        nombre={capitalizar(cliente.nombre_pila || "")}
        onCompletar={() => irA("perfil")}
      />

      {verDoc ? <VisorDocumento doc={verDoc} onCerrar={atras} /> : null}

      {detalleSiniestro}

      {pantallaAuto}

      <Toaster position="bottom-center" toastOptions={{ style: { marginBottom: 80 } }} />
    </div>
  );
}

/* ══════════════════ 🔑 Siniestros, trámites y casos legales ══════════════════ */

// Las listas juntas, en este orden: la ficha de su seguro (18/11), y lo más urgente.
// Si no tiene nada de una, esa sección no aparece.
function OtrasCosas({ fichas = [], fichasSonOtros = false, siniestros = [], tramites = [], casosLegales = [], onAbrirSiniestro, onVerDoc }) {
  return (
    <>
      {fichas.length ? (
        <>
          <Seccion>{fichasSonOtros ? (fichas.length > 1 ? "Tus otros seguros" : "Tu otro seguro") : fichas.length > 1 ? "Tus seguros" : "Tu seguro"}</Seccion>
          <FichasSeguro items={fichas} onVerDoc={onVerDoc} />
        </>
      ) : null}
      {siniestros.length ? (
        <>
          <Seccion>{siniestros.length > 1 ? "Tus siniestros" : "Tu siniestro"}</Seccion>
          <Siniestros items={siniestros} onAbrir={onAbrirSiniestro} />
        </>
      ) : null}
      {tramites.length ? (
        <>
          <Seccion>{tramites.length > 1 ? "Tus trámites" : "Tu trámite"}</Seccion>
          <Tramites items={tramites} />
        </>
      ) : null}
      {casosLegales.length ? (
        <>
          <Seccion>{casosLegales.length > 1 ? "Tus casos legales" : "Tu caso legal"}</Seccion>
          <CasosLegales casos={casosLegales} />
        </>
      ) : null}
    </>
  );
}

// 🛡️ La ficha de cada seguro sin cuponera (18/11/2026): qué auto, qué compañía, qué
//    cobertura y hasta cuándo. SIN plata (ni cuotas ni deuda). Si la póliza está subida
//    en PDF, al tocarla se abre. Ej:
//      🚗 CHEVROLET CLASSIC 2010
//         JKE029 · NRE Seguros
//         Cobertura B1 · Vence el 15/04/2027   (vencimiento de la póliza, no «cubierto hasta»:
//         la cobertura depende de que pague las cuotas)
function FichasSeguro({ items, onVerDoc }) {
  return (
    <Lista>
      {items.map((f, i) => {
        const doc = (f.documentos || [])[0];
        const cubre = (f.que_cubre || []).filter(Boolean).slice(0, 3);
        return (
          <Fila
            key={f.id}
            i={i}
            primera={i === 0}
            icono={<Icono3DTipo tipo={tipoIcono(f)} size={30} />}
            tono="marca"
            titulo={[nombreBien(f), f.anio].filter(Boolean).join(" ")}
            sub={
              <>
                {[f.patente, f.compania].filter(Boolean).join(" · ")}
                <span style={{ display: "block", marginTop: 1 }}>
                  {[f.cobertura ? `Cobertura ${f.cobertura}` : "", f.vigente_hasta ? `Vence el ${fmt(f.vigente_hasta)}` : ""]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                {f.numero_poliza ? <span style={{ display: "block", marginTop: 1 }}>Póliza N° {f.numero_poliza}</span> : null}
                {cubre.length ? (
                  <span style={{ display: "block", marginTop: 3, fontSize: 12.5 }}>Cubre: {cubre.join(" · ")}</span>
                ) : null}
              </>
            }
            derecha={doc ? <span style={{ fontSize: 13, fontWeight: 600, color: "var(--m)", flexShrink: 0 }}>Ver póliza</span> : null}
            onClick={doc && onVerDoc ? () => onVerDoc({ url: doc.url, nombre: nombreLindoDoc(doc.tipo, doc.nombre) || "Tu póliza" }) : undefined}
          />
        );
      })}
    </Lista>
  );
}

/** Barrita de pasos (ej: 3 de 5). Verde si terminó. */
function Pasos({ paso = 1, pasos = 5, fin = false }) {
  return (
    <span style={{ display: "flex", gap: 3, marginTop: 7, maxWidth: 160 }} aria-label={`Paso ${paso} de ${pasos}`}>
      {Array.from({ length: pasos }).map((_, k) => (
        <span
          key={k}
          style={{
            flex: 1, height: 4, borderRadius: 4,
            background: k < paso ? (fin ? "var(--ok)" : "var(--m)") : "var(--div)",
          }}
        />
      ))}
    </span>
  );
}

// 🚨 Cada siniestro: qué pasó, en qué paso está (con la fecha del último paso, ej. la de
//    la denuncia; no la del choque) y la barrita. 🆕 16/10: al tocarlo se abre el detalle
//    «Gestión de su siniestro» (SiniestroDetalle.jsx). El WhatsApp quedó adentro.
//    Sin notas internas: el servidor no las manda.
function Siniestros({ items, onAbrir }) {
  return (
    <Lista>
      {items.map((s, i) => (
        <Fila
          key={s.id}
          i={i}
          primera={i === 0}
          icono={<Icono3D nombre={s.abierto ? "siniestro" : "tick"} size={28} />}
          tono={s.abierto ? "aviso" : "ok"}
          resaltado={!s.abierto}
          titulo={[s.titulo || s.que_paso, s.patente].filter(Boolean).join(" · ")}
          sub={
            <>
              {s.estado_cliente}
              {s.fecha_estado ? <> · <span style={{ whiteSpace: "nowrap" }}>{fmt(s.fecha_estado)}</span></> : null}
              {s.fecha ? (
                <span style={{ display: "block", marginTop: 1 }}>Hecho del {fmtLargo(s.fecha)}</span>
              ) : null}
              <Pasos paso={s.paso} pasos={s.pasos} fin={!s.abierto} />
            </>
          }
          derecha={<span style={{ fontSize: 13, fontWeight: 600, color: "var(--m)", flexShrink: 0 }}>Ver</span>}
          onClick={onAbrir ? () => onAbrir(s) : undefined}
        />
      ))}
    </Lista>
  );
}

// 📂 Cada trámite de gestoría abre su página «Mi trámite» (cómo va, subir papeles).
function Tramites({ items }) {
  return (
    <Lista>
      {items.map((t, i) => (
        <Fila
          key={t.numero}
          i={i}
          primera={i === 0}
          icono={<Icono3D nombre={t.con_vehiculo ? "auto" : "tramite"} size={28} />}
          tono="ok"
          resaltado={t.listo}
          titulo={[t.tipo_txt, t.patente].filter(Boolean).join(" · ")}
          sub={
            <>
              <span style={t.listo ? { color: "var(--ok)", fontWeight: 600 } : undefined}>{t.estado_cliente}</span>
              {" · "}
              <span style={{ whiteSpace: "nowrap" }}>{t.numero}</span>
            </>
          }
          derecha={
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--m)", flexShrink: 0 }}>
              Ver cómo va
            </span>
          }
          href={t.link}
        />
      ))}
    </Lista>
  );
}

/* ══════════════════ ⚖️ Casos legales ══════════════════ */

// Cada caso abre su página «Mi caso» (cómo va, próximas fechas, subir papeles).
// Nunca muestra plata: el servidor ya la saca (legales/public_views.py).
function CasosLegales({ casos }) {
  return (
    <Lista>
      {casos.map((c, i) => (
        <Fila
          key={c.numero}
          i={i}
          primera={i === 0}
          icono={<Icono3D nombre="legal" size={28} />}
          titulo={c.tema_label}
          sub={
            <>
              {c.estado_label} · <span style={{ whiteSpace: "nowrap" }}>{c.numero}</span>
            </>
          }
          derecha={
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--m)", flexShrink: 0 }}>
              Ver cómo va
            </span>
          }
          href={c.link}
        />
      ))}
    </Lista>
  );
}

/* ══════════════════ Fila de un seguro ══════════════════ */

function FilaSeguro({ poliza, onClick, primera, i = 0 }) {
  const s = situacionPago(poliza);
  const montoFinal = s.estado === "vencido" && s.vencidos > 1 ? s.total : s.monto;
  const sub = [poliza.patente, poliza.compania].filter(Boolean).join(" · ");
  const debe = s.estado !== "al_dia";

  // El color y el ícono del estado. En el mockup el estado va DEBAJO del
  // monto con su ícono al lado, no como un chip suelto.
  const tono =
    s.estado === "vencido" ? "var(--al)"
    : s.estado === "proximo" ? "var(--wa)"
    : "var(--ok)";

  const texto =
    s.estado === "vencido"
      ? (s.vencidos > 1 ? `${s.vencidos} vencidos` : "Vencido")
      : s.estado === "proximo"
      ? fmtLargo(s.fecha)
      : "Al día";

  /* 🤫 Si está al día, no muestra NADA a la derecha.
     El chip "✓ Al día" ocupaba lugar y no decía nada nuevo: si no hay monto,
     ya se entiende. Y sin él, los que sí deben saltan solos — que es a
     dónde queremos que vaya el ojo. */
  const derecha = !debe ? null : (
    <span style={{ textAlign: "right", flexShrink: 0 }}>
      {/* 🙈 Las coberturas sin precio publicado (NRE con RC) muestran una
             invitación en vez del número: el importe lo pone la oficina y
             se mueve. Un precio viejo en pantalla termina en discusión. */}
      <span
        style={{
          display: "block",
          fontSize: s.sinPrecio ? 13.5 : 16,
          fontWeight: s.sinPrecio ? 600 : 700,
          color: s.sinPrecio ? "var(--m)" : undefined,
          letterSpacing: "-.02em", fontVariantNumeric: "tabular-nums",
        }}
      >
        {s.sinPrecio ? "Consultanos" : money(montoFinal)}
      </span>
      <span
        style={{
          display: "flex", alignItems: "center", justifyContent: "flex-end",
          gap: 4, marginTop: 3, fontSize: 12, fontWeight: 600, color: tono,
        }}
      >
        {s.estado === "vencido" ? <IconAlerta size={13} w={2} /> : <IconReloj size={13} />}
        <span>{texto}</span>
      </span>
    </span>
  );

  return (
    <Fila
      primera={primera}
      i={i}
      icono={<Icono3DTipo tipo={tipoIcono(poliza)} size={30} />}
      tono="marca"
      titulo={nombreBien(poliza)}
      sub={sub}
      derecha={derecha}
      onClick={onClick}
    />
  );
}

/* ══════════════════ 🚨 Grúa (pestaña propia) ══════════════════ */

/* Antes esto vivía adentro de la ficha de cada auto. Para llegar había que
   entrar al portal, elegir el auto y bajar hasta el bloque: tres pasos parado
   en la banquina, con el auto cruzado.

   Ahora tiene pestaña propia: un toque desde donde esté.

   Con UN auto (el caso normal) va el botón grande y listo. Con varios, una
   fila por auto: la grúa es POR PÓLIZA — cada compañía tiene su 0800 y su
   carencia, así que un botón único no sabría a quién llamar. */
function PantallaGrua({ polizas = [] }) {
  const tel = (t) => `tel:${String(t || "").replace(/[^0-9+]/g, "")}`;

  if (polizas.length === 1) {
    const p = polizas[0];
    const g = p.asistencia;

    return (
      <>
        <Seccion>Si te quedaste en la calle</Seccion>

        {g.disponible ? (
          <a
            href={tel(g.telefono)}
            className="portal-tap"
            style={{
              display: "block", margin: "0 15px", padding: "24px 20px",
              borderRadius: 16, background: "var(--al-bg)", color: "var(--al)",
              textAlign: "center", textDecoration: "none",
            }}
          >
            <span style={{ display: "block", fontSize: 19, fontWeight: 700, letterSpacing: "-.02em" }}>
              Llamar a la grúa
            </span>
            <span style={{ display: "block", fontSize: 15, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
              {g.telefono}
            </span>
          </a>
        ) : (
          /* En carencia: no se deja tocar y se dice desde cuándo. Mejor eso a
             que llame y le digan que no. */
          <div
            style={{
              margin: "0 15px", padding: "22px 20px", borderRadius: 16,
              background: "var(--wa-bg)", color: "var(--wa)", textAlign: "center",
            }}
          >
            <span style={{ display: "block", fontSize: 17, fontWeight: 700, letterSpacing: "-.02em" }}>
              Todavía no tenés grúa
            </span>
            <span style={{ display: "block", fontSize: 14, marginTop: 4 }}>
              Disponible a partir del {fmtLargo(g.disponible_desde)}
            </span>
          </div>
        )}

        <div style={{ textAlign: "center", fontSize: 13, color: "var(--t2)", marginTop: 12 }}>
          {nombreBien(p)} · {p.compania}
        </div>
      </>
    );
  }

  return (
    <>
      <Seccion>Si te quedaste en la calle</Seccion>
      <Lista>
        {polizas.map((p, i) => {
          const g = p.asistencia;
          const fila = (
            <Fila
              primera={i === 0}
              i={i}
              icono={<Icono3D nombre={g.disponible ? "grua" : "reloj"} size={28} />}
              tono={g.disponible ? "alerta" : "aviso"}
              resaltado
              titulo={nombreBien(p)}
              sub={
                g.disponible
                  ? `${p.compania} · ${g.telefono}`
                  : `Disponible a partir del ${fmtLargo(g.disponible_desde)}`
              }
              derecha={
                g.disponible ? (
                  <span style={{ fontSize: 14, fontWeight: 600, color: "var(--al)", flexShrink: 0 }}>
                    Llamar
                  </span>
                ) : null
              }
            />
          );
          // El `<a>` va por fuera (y no con la prop `href` de Fila) porque
          // esa prop abre en pestaña nueva, y un `tel:` tiene que dispararle
          // el marcador al teléfono, no abrir nada.
          return g.disponible ? (
            <a key={p.id} href={tel(g.telefono)} style={{ display: "block", textDecoration: "none" }}>
              {fila}
            </a>
          ) : (
            <div key={p.id}>{fila}</div>
          );
        })}
      </Lista>
    </>
  );
}

/* ══════════════════ Detalle de una póliza ══════════════════ */

function DetallePoliza({
  p, verCobertura, onToggleCobertura,
  onVerPagos, onVerDoc, nombreCliente,
}) {
  const s = situacionPago(p);
  const docs = p.documentos || [];
  const cubre = p.que_cubre || [];
  const ojo = p.ojo_con || [];

  return (
    <>
      {/* 🚨 LA GRÚA YA NO VIVE ACÁ.
          Se mudó a su propia pestaña del menú de abajo (ver PantallaGrua).
          Adentro de la ficha del auto quedaba a tres pasos: entrar, elegir el
          auto y bajar. Parado en la banquina eso es una eternidad.

          Y sacarla de acá deja el ESTADO DE PAGO arriba de todo, que es lo
          que tiene que pesar cuando el cliente entra tranquilo. */}

      {/* 💳 ESTADO DE PAGO — PRIMERO DE TODO.
          Es lo único de esta pantalla que tiene fecha límite. Antes venía
          después de la grúa y de cuatro filas de cobertura: el cliente
          scrolleaba media pantalla de dato fijo para llegar a lo urgente.

          El título va en rojo (tono="alerta") y el ícono también
          (`resaltado`). Es la ÚNICA fila del portal que se pinta así: si
          todas gritaran, ninguna se escucharía.

          Lleva directo a los cupones de esta póliza. */}
      {s.estado !== "al_dia" && pagosDe(p).length ? (
        <>
          <Seccion tono={s.estado === "vencido" ? "alerta" : undefined}>Estado de pago</Seccion>
          <Lista>
            <Fila
              primera
              icono={<Icono3D nombre={s.estado === "vencido" ? "alerta" : "reloj"} size={28} />}
              tono={s.estado === "vencido" ? "alerta" : "aviso"}
              resaltado={s.estado === "vencido"}
              titulo={
                s.estado === "vencido"
                  ? (s.vencidos > 1 ? `${s.vencidos} pagos vencidos` : "Pago vencido")
                  : "Próximo pago"
              }
              sub={fmtLargo(s.fecha)}
              derecha={
                <span style={{ fontSize: 15.5, fontWeight: 600, flexShrink: 0 }}>
                  {money(s.estado === "vencido" && s.vencidos > 1 ? s.total : s.monto)}
                </span>
              }
              onClick={onVerPagos}
            />
          </Lista>
        </>
      ) : null}

      <Seccion>Tu cobertura</Seccion>
      <Lista>
        <FilaDato
          primera
          label="Cobertura"
          valor={p.cobertura || "—"}
          mas={verCobertura ? "Ocultar" : "Ver detalle"}
          onClick={onToggleCobertura}
        />

        <div className={`portal-panel${verCobertura ? " abierto" : ""}`}>
          <div>
            {(cubre.length || ojo.length) ? (
              <div style={{ borderTop: "1px solid var(--div)", padding: "12px 16px 14px" }}>
                {cubre.map((x, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex", gap: 11, alignItems: "flex-start",
                      fontSize: 14, color: "var(--t2)", padding: "7px 0",
                    }}
                  >
                    <span style={{ color: "var(--ok)", marginTop: 1, flexShrink: 0 }}>
                      <IconTick size={15} />
                    </span>
                    <span>{x}</span>
                  </div>
                ))}

                {/* ⚠️ LA LETRA CHICA, EN CRIOLLO.
                    Todo esto está en la póliza, pero en las hojas de cláusulas
                    que nadie lee. Sacarlo a la superficie evita la discusión en
                    el mostrador: el cliente se entera ANTES, no cuando reclama.

                    Sale del PDF (ver polizas/views/lector_pdf.py). Si el papel
                    no lo dice, la línea no aparece: no se le advierte de más. */}
                {ojo.length ? (
                  <div style={{ marginTop: 10, paddingTop: 12, borderTop: "1px solid var(--div)" }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--t3)", marginBottom: 6 }}>
                      Tené en cuenta
                    </div>
                    {ojo.map((x, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex", gap: 11, alignItems: "flex-start",
                          fontSize: 13.5, color: "var(--t3)", padding: "5px 0", lineHeight: 1.45,
                        }}
                      >
                        <span style={{ flexShrink: 0, marginTop: 1 }}>·</span>
                        <span>{x}</span>
                      </div>
                    ))}

                    {/* El robo por partes no lista las piezas en NINGÚN lado de
                        la póliza. Que pregunten: es más honesto que inventar. */}
                    {p.oficina_whatsapp ? (
                      <a
                        href={waLink(
                          p.oficina_whatsapp,
                          `Hola, soy ${nombreCliente}. Quería saber qué partes me cubre el seguro de mi ${nombreBien(p)}.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "inline-block", marginTop: 10, fontSize: 13.5,
                          fontWeight: 600, color: "var(--m)",
                        }}
                      >
                        Consultanos por WhatsApp
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            <FilaDato label="Aseguradora" valor={p.compania || "—"} />
            {/* 💰 El número COMPLETO, sin tener que tocar.
                Antes mostraba "$21,5 millones" y había que tocar dos veces para
                ver el número real. Entra perfecto en la fila.
                Y la etiqueta dice QUÉ SIGNIFICA: "suma asegurada" es jerga. */}
            {p.suma_asegurada ? (
              <FilaDato label="Si te lo roban, cobrás" valor={money(p.suma_asegurada)} />
            ) : null}
            {p.fecha_emision ? <FilaDato label="Desde" valor={fmt(p.fecha_emision)} /> : null}
          </div>
        </div>
      </Lista>

      <Seccion>Documentos</Seccion>
      {docs.length ? (
        <Lista>
          {docs.map((d, i) => (
            <Fila
              key={`${d.url}-${i}`}
              primera={i === 0}
              icono={<Icono3D nombre="papeles" size={28} />}
              titulo={nombreLindoDoc(d.tipo, d.nombre)}
              sub="Ver documento"
              onClick={() => onVerDoc({ url: d.url, nombre: nombreLindoDoc(d.tipo, d.nombre) })}
            />
          ))}
        </Lista>
      ) : (
        <Vacio
          titulo="Todavía no están disponibles"
          sub="Los estamos cargando."
          boton={
            p.oficina_whatsapp ? (
              <a
                href={waLink(p.oficina_whatsapp, `Hola, soy ${nombreCliente}. Necesito los papeles de mi ${nombreBien(p)}.`)}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "block", marginTop: 12, background: "var(--m)", color: "#fff",
                  borderRadius: 11, padding: 12, fontSize: 14, fontWeight: 600, textAlign: "center",
                }}
              >
                Solicitarlos
              </a>
            ) : null
          }
        />
      )}
    </>
  );
}

/** Fila de dato: etiqueta a la izquierda, valor a la derecha. */
function FilaDato({ label, valor, mas, onClick, primera }) {
  const contenido = (
    <>
      {!primera ? (
        <span style={{ position: "absolute", top: 0, left: 20, right: 0, height: 1, background: "var(--div)" }} />
      ) : null}
      <span style={{ fontSize: 14, color: "var(--t2)" }}>{label}</span>
      <span style={{ textAlign: "right" }}>
        <span style={{ display: "block", fontSize: 14.5, fontWeight: 500 }}>{valor}</span>
        {mas ? (
          <span
            style={{
              display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 4,
              fontSize: 12, fontWeight: 600, color: "var(--m)", marginTop: 2,
            }}
          >
            {mas} <IconAbajo size={11} />
          </span>
        ) : null}
      </span>
    </>
  );

  const estilo = {
    display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14,
    padding: "14px 20px", position: "relative", background: "none", border: "none",
    width: "100%", fontFamily: "inherit", color: "var(--t1)", textAlign: "left",
    cursor: onClick ? "pointer" : "default",
  };

  if (onClick) return <button onClick={onClick} style={estilo}>{contenido}</button>;
  return <div style={estilo}>{contenido}</div>;
}
