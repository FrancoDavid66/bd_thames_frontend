// src/data/novedades.js
//
// 📣 NOTICIAS DE THAMES (Franco 23/11/2026) — lo que se ve al tocar «Noticias» en el header.
//    Cada vez que sale algo nuevo en la app se agrega ACÁ, ARRIBA DE TODO, y a todos les
//    aparece el numerito rojo hasta que lo leen.
//
//    {
//      id:     "2026-11-23-consultas"   ← único y que no cambie (con él se sabe quién ya la leyó)
//      fecha:  "2026-11-23"
//      emoji:  "💬"
//      titulo: "..."                     ← corto
//      texto:  "..."                     ← en palabras simples, como se lo explicarías a los chicos
//      link:   { to: "/legales/consulta", texto: "Probarlo" }   (opcional)
//      roles:  ["ADMIN"]                 ← opcional: solo la ven esos roles (sin esto, todos)
//    }
//
//    Para que un botón del menú BRILLE con «NUEVO», en components/layout/menuData.js se le
//    pone `nuevo: "AAAA-MM-DD"` (la fecha hasta la que brilla).

export const NOVEDADES = [
  {
    id: "2026-12-29-titular-papel",
    fecha: "2026-12-29",
    emoji: "🚗",
    titulo: "Siniestros: titular del auto y qué papel tiene",
    texto:
      "Al cargar un siniestro, la pregunta «¿El cliente es el titular del auto?» ahora tiene «En trámite». Si no es " +
      "«Sí», pregunta qué papel tiene: 08 firmado, 08 en blanco o ningún papel. El abogado lo ve en un cartelito " +
      "(ej. «⚠️ Titular: No · 08 firmado») y lo puede corregir tocándolo.",
    link: { to: "/siniestros", texto: "Ver siniestros" },
  },
  {
    id: "2026-12-29-siniestros-4-etapas",
    fecha: "2026-12-29",
    emoji: "👣",
    titulo: "Siniestros: el cliente ve solo 4 etapas",
    texto:
      "En su portal el cliente ahora ve: «Recibimos su siniestro» → «En gestión» → «Acuerdo alcanzado · pago en " +
      "proceso» → «Gestión finalizada» (si chocó él: «En trámite en la compañía»). Ustedes siguen con los mismos " +
      "estados de siempre; en el detalle del siniestro dice qué ve el cliente.",
    link: { to: "/siniestros", texto: "Ver siniestros" },
  },
  {
    id: "2026-12-29-para-verificar",
    fecha: "2026-12-29",
    emoji: "🔎",
    titulo: "Consultas: ahora quedan «Para verificar»",
    texto:
      "Lo que cargan en Consultas ya no va directo al abogado, la escribana ni la gestoría. Queda «Para verificar»: " +
      "Franco lo revisa y lo deriva al profesional. Por eso al cargar ya no se elige abogado ni turno. Cuando el " +
      "caso ya tiene profesional, le dan el turno desde el caso, como siempre.",
    link: { to: "/legales/casos", texto: "Ver consultas" },
  },
  {
    id: "2026-12-29-tratativa",
    fecha: "2026-12-29",
    emoji: "🤝",
    titulo: "Siniestros: estado nuevo «En tratativa»",
    texto:
      "Va después de «En mediación»: la audiencia ya fue y siguen negociando con la compañía (todavía no hay " +
      "convenio). Se elige desde el estado del siniestro, igual que los demás. El cliente en su portal ve " +
      "«En negociación con la aseguradora».",
    link: { to: "/siniestros", texto: "Ver siniestros" },
  },
  {
    id: "2026-12-23-siniestros-app",
    fecha: "2026-12-23",
    emoji: "📱",
    titulo: "Los avisos de los clientes entran solos como siniestro",
    texto:
      "Cuando un cliente avisa un choque desde el link, ya aparece en Siniestros como «Nuevo · sin contactar» " +
      "con la etiqueta «📱 Cargado por el cliente», con sus fotos y los datos del otro. Si la póliza no coincide " +
      "dice «Póliza sin verificar». Si ya había uno con la misma patente y fecha, queda en «Avisos de clientes» " +
      "para unirlo o crearlo igual. Los que son prueba o error se pueden descartar.",
    link: { to: "/siniestros", texto: "Ver siniestros" },
  },
  {
    id: "2026-11-24-whatsapp",
    fecha: "2026-11-24",
    emoji: "📲",
    titulo: "Nuevo: panel de WhatsApp",
    texto:
      "Ves quién está esperando respuesta en cada línea de WhatsApp y cuánto tardan en contestar. " +
      "Si alguien espera más de 15 minutos, aparece en rojo. Por ahora está la línea de Siniestros; después se suman las oficinas.",
    link: { to: "/whatsapp", texto: "Ver el panel" },
    roles: ["ADMIN"],
  },
  {
    id: "2026-11-23-consultas",
    fecha: "2026-11-23",
    emoji: "💬",
    titulo: "«Legales» ahora se llama «Consultas»",
    texto:
      "Todo lo que pregunta el cliente, en un solo lugar: ART, escribanía y contratos (boleto, cesión de derechos, poder), papeles de la casa, gestoría del auto (08, cédula, libre deuda), defensa del consumidor, familia, penal y trabajo. Tocá «Consulta rápida»: un chat te pregunta de a una cosa y no hace falta saber de leyes. Al guardar, Franco ya sabe a quién llamar.",
    link: { to: "/legales/consulta", texto: "Probar la consulta rápida" },
  },
  {
    id: "2026-11-23-aviso-siniestro",
    fecha: "2026-11-23",
    emoji: "🚨",
    titulo: "Link para que el cliente avise un siniestro",
    texto:
      "Si un cliente choca o le roban, mandale el link desde Siniestros → «Mandar link por WhatsApp». Lo llena en 2 minutos desde el celu (con fotos y los datos del otro) y aparece en «Avisos de clientes». Con un botón lo cargás como siniestro.",
    link: { to: "/siniestros", texto: "Ir a Siniestros" },
  },
];
