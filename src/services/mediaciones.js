// src/services/mediaciones.js
// 🏛️ Agenda de mediaciones (se hacen en 5 Esquinas). Ver siniestros/mediaciones.py.
//   await pedirMediaciones()            → { mediaciones: [{ id, fecha: "2026-12-14", hora: "13:30", cliente, patente,
//                                            compania, oficina, telefono, modalidad, link, estado, abogado }] }
//   await pedirMediaciones("pasadas")   → las que ya pasaron
import api from "./api";

export const pedirMediaciones = (cuando = "proximas") =>
  api.get("/siniestros/mediaciones/", { params: cuando === "pasadas" ? { cuando } : {} }).then((r) => r.data);

/**
 * ¿Ve la sección «Mediaciones»? El admin, el abogado y la gente de 5 Esquinas (ahí se hacen).
 * Ej: veMediaciones({ perfil: { rol: "OFICINA", oficina_nombre: "5 esquinas" } }) → true
 */
export function veMediaciones(user) {
  const rol = user?.perfil?.rol || user?.rol;
  if (rol === "ADMIN" || rol === "ABOGADO" || user?.is_superuser) return true;
  return /esquina/i.test(user?.perfil?.oficina_nombre || "");
}
