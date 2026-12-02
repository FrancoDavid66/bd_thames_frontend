// src/services/uso.js
// 📊 Uso de la app (solo admin). Ej:
//   await pedirUso({ desde: "2026-11-26", hasta: "2026-12-02", oficina: 3, usuario: "", con_admin: 0 })
//   → { totales, secciones: [{ seccion, visitas, minutos, personas, clics, min_por_visita }], sin_uso, oficinas,
//       personas, por_dia, por_hora, botones, filtros }
import api from "./api";

export const pedirUso = (params) => api.get("/uso/resumen/", { params }).then((r) => r.data);
