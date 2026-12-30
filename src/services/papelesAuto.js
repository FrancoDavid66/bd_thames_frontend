// src/services/papelesAuto.js
// 🚗 «Su auto al día» (30/12/2026): los papeles que mandan los clientes desde el portal.
//   await pedirPapelesAuto("REVISION")  → { papeles: [...], pendientes: 3 }   (APROBADO · RECHAZADO · TODOS)
//   await aprobarPapelAuto(12, "2027-01-17")
//   await rechazarPapelAuto(12, "Se ve borrosa")
// Ver clientes/views_auto.py.
import api from "./api";

export const pedirPapelesAuto = (estado = "REVISION") =>
  api.get("/clientes/papeles-auto/", { params: { estado } }).then((r) => r.data);

export const aprobarPapelAuto = (id, vence) =>
  api.post(`/clientes/papeles-auto/${id}/aprobar/`, vence ? { vence } : {}).then((r) => r.data);

export const rechazarPapelAuto = (id, motivo) =>
  api.post(`/clientes/papeles-auto/${id}/rechazar/`, { motivo }).then((r) => r.data);
