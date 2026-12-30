// src/components/clientes/ClienteDatosPersonalesCard.jsx
import { memo } from "react";
import { motion } from "framer-motion";
import dayjs from "dayjs";
import {
  HiIdentification,
  HiPhone,
  HiMail,
  HiLocationMarker,
  HiCalendar,
  HiBriefcase,
  HiHeart,
  HiGift,
} from "react-icons/hi";

// 🤝 Club Thames · «Traé un amigo» (30/12/2026): en qué quedó cada premio de $5.000.
const TEXTO_AMIGO = {
  esperando: "falta que pague su primera cuota",
  ganado: "$5.000 ganados, se descuentan en su próxima cuota NRE",
  asignado: "$5.000 que salen solos",
  usado: "$5.000 ya usados",
};
const TEXTO_BIENVENIDA = {
  esperando: "se descuenta de su primera cuota NRE",
  asignado: "sale solo",
  usado: "ya usado",
};

// 🎁 Club Thames (28/10/2026) — mismas opciones que el backend.
const ESTADO_CIVIL = {
  SOLTERO: "Soltero/a", EN_PAREJA: "En pareja", CASADO: "Casado/a",
  CON_HIJOS: "Con hijos", SEPARADO: "Separado/a", VIUDO: "Viudo/a",
};

const fmt = (d) => (d ? dayjs(d).format("DD-MM-YYYY") : "-");

// Normaliza para comparar sin tildes ni mayúsculas ("COMPLETO" -> "completo")
const normEstado = (v) =>
  String(v ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

function ClienteDatosPersonalesCard({ cliente }) {
  if (!cliente) return null;

  // 🚀 FIX: el backend manda estado "COMPLETO" / "BORRADOR" (no true/"activo").
  //    Antes esto siempre daba "Inactivo". Ahora lee el valor real.
  const est = normEstado(cliente.estado);
  const estadoCompleto = est.includes("completo");
  const estadoTone = estadoCompleto
    ? "bg-duo-verde-soft dark:bg-[var(--color-duo-verde-soft-dark)] text-duo-verde-sombra dark:text-duo-verde"
    : "bg-duo-amarillo-soft dark:bg-[var(--color-duo-amarillo-soft-dark)] text-duo-amarillo-sombra dark:text-duo-amarillo";
  const estadoLabel = estadoCompleto ? "Completo" : "Incompleto";

  const faltaBadge = "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-duo-rojo-soft dark:bg-[var(--color-duo-rojo-soft-dark)] text-duo-rojo ml-2";

  return (
    <motion.section
      className="rounded-xl bg-card dark:bg-card-dark border border-linea dark:border-linea-dark overflow-hidden h-full flex flex-col"
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-linea dark:border-linea-dark bg-surface dark:bg-surface-dark flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 w-11 rounded-xl bg-duo-azul-soft dark:bg-[var(--color-duo-azul-soft-dark)] flex items-center justify-center text-duo-azul-sombra dark:text-duo-azul shrink-0">
            <HiIdentification className="text-xl" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-semibold text-titulo dark:text-titulo-dark truncate">
              Datos Personales
            </h2>
            <p className="text-[11px] text-suave dark:text-suave-dark mt-0.5 truncate">
              Contacto y Documentación
            </p>
          </div>
        </div>
        <span className={`shrink-0 inline-flex items-center px-3 py-1 rounded-full text-[11px] font-medium ${estadoTone}`}>
          {estadoLabel}
        </span>
      </div>

      <div className="flex-1 p-4 sm:p-5 flex flex-col gap-5 overflow-y-auto scrollbar-hide">

        {/* Identificadores Principales */}
        <div className="flex flex-wrap items-center justify-between gap-y-3 gap-x-4 pb-4 border-b border-linea dark:border-linea-dark">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-suave dark:text-suave-dark">DNI / CUIT</span>
            <span className="text-titulo dark:text-titulo-dark font-mono font-semibold text-sm sm:text-base">{cliente.dni_cuit_cuil || "—"}</span>
          </div>

          {cliente.alias && (
            <div className="flex flex-col gap-1 border-l border-linea dark:border-linea-dark pl-4">
              <span className="text-[11px] text-suave dark:text-suave-dark">Alias</span>
              <span className="text-duo-azul font-medium text-sm truncate max-w-[120px] sm:max-w-[200px]">{cliente.alias}</span>
            </div>
          )}

          {cliente.id && (
            <div className="flex flex-col gap-1 ml-auto text-right">
              <span className="text-[11px] text-suave dark:text-suave-dark">ID Sist.</span>
              <span className="text-suave dark:text-suave-dark font-mono font-medium text-sm">#{cliente.id}</span>
            </div>
          )}
        </div>

        {/* Grid de datos en cajas (Mobile friendly) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">

          {/* Teléfono */}
          <div className="flex gap-3 items-start bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark p-3 sm:p-4 rounded-xl">
            <div className="h-9 w-9 rounded-lg bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark flex items-center justify-center shrink-0">
              <HiPhone className="text-duo-azul text-lg" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] text-suave dark:text-suave-dark mb-0.5">Teléfono / WhatsApp</span>
              {cliente.telefono ? (
                <a href={`tel:${cliente.telefono}`} className="text-sm font-medium text-titulo dark:text-titulo-dark hover:text-duo-azul transition-colors truncate">
                  {cliente.telefono}
                </a>
              ) : (
                <span className="text-sm font-medium text-suave dark:text-suave-dark">—</span>
              )}
            </div>
          </div>

          {/* Email */}
          <div className="flex gap-3 items-start bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark p-3 sm:p-4 rounded-xl">
            <div className="h-9 w-9 rounded-lg bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark flex items-center justify-center shrink-0">
              <HiMail className="text-duo-azul text-lg" />
            </div>
            <div className="flex flex-col min-w-0 w-full">
              <span className="text-[11px] text-suave dark:text-suave-dark mb-0.5">Correo Electrónico</span>
              {cliente.email ? (
                <a href={`mailto:${cliente.email}`} className="text-sm font-medium text-titulo dark:text-titulo-dark hover:text-duo-azul transition-colors block truncate w-full" title={cliente.email}>
                  {cliente.email}
                </a>
              ) : (
                <span className={faltaBadge}>Falta</span>
              )}
            </div>
          </div>

          {/* Dirección */}
          <div className="flex gap-3 items-start bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark p-3 sm:p-4 rounded-xl sm:col-span-2">
            <div className="h-9 w-9 rounded-lg bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark flex items-center justify-center shrink-0">
              <HiLocationMarker className="text-duo-azul text-lg" />
            </div>
            <div className="flex flex-col min-w-0 w-full">
              <span className="text-[11px] text-suave dark:text-suave-dark mb-0.5">Dirección y Localidad</span>
              <span className="text-sm font-medium text-titulo dark:text-titulo-dark leading-snug">
                {cliente.direccion || "—"}
                {cliente.localidad && (
                  <span className="text-suave dark:text-suave-dark font-normal ml-1">· {cliente.localidad}</span>
                )}
                {!cliente.localidad && !cliente.direccion && <span className={faltaBadge}>Falta</span>}
              </span>
            </div>
          </div>

          {/* 🎁 Estado civil */}
          <div className="flex gap-3 items-start bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark p-3 sm:p-4 rounded-xl">
            <div className="h-9 w-9 rounded-lg bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark flex items-center justify-center shrink-0">
              <HiHeart className="text-duo-azul text-lg" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] text-suave dark:text-suave-dark mb-0.5">Estado civil</span>
              {cliente.estado_civil ? (
                <span className="text-sm font-medium text-titulo dark:text-titulo-dark">
                  {ESTADO_CIVIL[cliente.estado_civil] || cliente.estado_civil}
                </span>
              ) : (
                <span className={faltaBadge}>Falta</span>
              )}
            </div>
          </div>

          {/* 🎁 Ocupación */}
          <div className="flex gap-3 items-start bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark p-3 sm:p-4 rounded-xl">
            <div className="h-9 w-9 rounded-lg bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark flex items-center justify-center shrink-0">
              <HiBriefcase className="text-duo-azul text-lg" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] text-suave dark:text-suave-dark mb-0.5">Ocupación</span>
              {cliente.ocupacion ? (
                <span className="text-sm font-medium text-titulo dark:text-titulo-dark truncate">{cliente.ocupacion}</span>
              ) : (
                <span className={faltaBadge}>Falta</span>
              )}
            </div>
          </div>

          {/* 🎁 Club Thames (solo si la oficina está en la prueba) */}
          {cliente.club?.activo && (
            <div className="flex gap-3 items-start bg-duo-verde-soft dark:bg-[var(--color-duo-verde-soft-dark)] border border-linea dark:border-linea-dark p-3 sm:p-4 rounded-xl sm:col-span-2">
              <div className="h-9 w-9 rounded-lg bg-card dark:bg-card-dark flex items-center justify-center shrink-0">
                <HiGift className="text-duo-verde-sombra dark:text-duo-verde text-lg" />
              </div>
              <div className="flex flex-col min-w-0 gap-0.5">
                <span className="text-[11px] text-suave dark:text-suave-dark">Club Thames</span>
                <span className="text-sm font-semibold text-titulo dark:text-titulo-dark">
                  {cliente.club.perfil_porcentaje === 100
                    ? `Perfil completo · $${Number(cliente.club.premio_perfil || 2000).toLocaleString("es-AR")} de regalo (una vez, sale solo en la cuota)`
                    : `Perfil al ${cliente.club.perfil_porcentaje}% · falta: ${(cliente.club.perfil_faltan || []).join(", ").toLowerCase()}`}
                </span>
                <span className="text-[12px] text-suave dark:text-suave-dark">
                  Código: <b className="font-mono">{cliente.club.codigo_invitacion || "se crea al entrar al portal"}</b>
                  {" · "}Invitó a {cliente.club.invitados || 0}
                  {cliente.invitado_por_nombre ? ` · Lo trajo: ${cliente.invitado_por_nombre}` : ""}
                </span>
                {/* 🤝 30/12/2026: los premios del amigo salen solos en las cuotas; acá se ve en qué quedó cada uno. */}
                {(cliente.club.amigos || []).map((a, i) => (
                  <span key={i} className="text-[12px] text-suave dark:text-suave-dark">
                    {a.nombre}: {TEXTO_AMIGO[a.estado] || a.estado}
                    {a.estado === "asignado" && a.cuota_vence ? ` (cuota del ${a.cuota_vence.split("-").reverse().slice(0, 2).join("/")})` : ""}
                  </span>
                ))}
                {cliente.club.bienvenida ? (
                  <span className="text-[12px] text-suave dark:text-suave-dark">
                    Su regalo por venir recomendado ($2.000): {TEXTO_BIENVENIDA[cliente.club.bienvenida.estado] || cliente.club.bienvenida.estado}
                    {cliente.club.bienvenida.cuota_vence ? ` (cuota del ${cliente.club.bienvenida.cuota_vence.split("-").reverse().slice(0, 2).join("/")})` : ""}
                  </span>
                ) : null}
              </div>
            </div>
          )}

          {/* Fecha de Nacimiento */}
          <div className="flex gap-3 items-start bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark p-3 sm:p-4 rounded-xl sm:col-span-2">
            <div className="h-9 w-9 rounded-lg bg-surface dark:bg-surface-dark border border-linea dark:border-linea-dark flex items-center justify-center shrink-0">
              <HiCalendar className="text-duo-azul text-lg" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] text-suave dark:text-suave-dark mb-0.5">Fecha de Nacimiento</span>
              <span className="text-sm font-medium text-titulo dark:text-titulo-dark">
                {fmt(cliente.fecha_nacimiento)}
              </span>
            </div>
          </div>

        </div>
      </div>
    </motion.section>
  );
}

export default memo(ClienteDatosPersonalesCard);
