// src/components/pagos/ReciboCliente.jsx
// 🧾 30/12/2026 (Franco): al lado de cada cobro, el RECIBO que mandó el cliente.
//
//    El cliente paga por Mercado Pago o por el banco y después manda el ticket por WhatsApp.
//    Los chicos lo suben acá y queda guardado con la cuota: si la compañía pide el comprobante
//    de una transferencia, está ahí y no rechaza el pago.
//
//    · Sin recibo  → «Subir recibo» (en ámbar si se cobró por transferencia: es el que falta).
//    · Con recibo  → «✓ Recibo» (verde, abre el archivo) + un lápiz para cambiarlo si se subió el equivocado.
//    Acepta foto o PDF. Backend: POST /api/cuotas/<id>/recibo/ (pagos/views.py).

import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { HiCamera, HiCheckCircle, HiDocumentText, HiPencil, HiUpload, HiX } from "react-icons/hi";
import api from "../../services/api";
import { uploadToCloudinary } from "../../utils/cloudinary";
import { comprimirImagen } from "../../utils/comprimirImagen";

const MAX_MB = 10;

export default function ReciboCliente({ cuota, className = "" }) {
  const [recibo, setRecibo] = useState({
    url: cuota?.recibo_url || "",
    por: cuota?.recibo_subido_por_nombre || "",
    en: cuota?.recibo_subido_en || "",
  });
  const [subiendo, setSubiendo] = useState(false);
  const [menu, setMenu] = useState(false);
  const inputCamara = useRef(null);
  const inputArchivo = useRef(null);

  if (!cuota?.id || !cuota?.pagado) return null;

  const falta = !recibo.url && cuota.forma_pago === "transferencia";

  const subir = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setMenu(false);
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`El archivo pesa más de ${MAX_MB} MB. Probá con una foto.`);
      return;
    }
    setSubiendo(true);
    try {
      const archivo = file.type.startsWith("image/") ? await comprimirImagen(file) : file;
      const up = await uploadToCloudinary(archivo, "pagos/recibos");
      const { data } = await api.post(`/cuotas/${cuota.id}/recibo/`, { url: up.secure_url, public_id: up.public_id });
      setRecibo({ url: data.recibo_url, por: data.recibo_subido_por_nombre, en: data.recibo_subido_en });
      toast.success("Recibo guardado en este cobro");
    } catch (err) {
      console.error("[recibo] ", err);
      toast.error(err?.response?.data?.detail || "No se pudo subir el recibo. Probá de nuevo.");
    } finally {
      setSubiendo(false);
    }
  };

  const base =
    "h-10 px-2 rounded-lg border text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 w-full whitespace-nowrap min-w-0";

  return (
    <div className={`relative ${className}`}>
      <input ref={inputCamara} type="file" accept="image/*" capture="environment" onChange={subir} className="hidden" />
      <input ref={inputArchivo} type="file" accept="image/*,application/pdf" onChange={subir} className="hidden" />

      {recibo.url ? (
        <div className="flex gap-1">
          <a
            href={recibo.url}
            target="_blank"
            rel="noreferrer"
            title={[recibo.por && `Lo subió ${recibo.por}`, recibo.en && new Date(recibo.en).toLocaleString("es-AR")].filter(Boolean).join(" · ")}
            className={`${base} border-duo-verde/50 bg-duo-verde-soft dark:bg-[var(--color-duo-verde-soft-dark)] text-duo-verde-sombra dark:text-duo-verde hover:brightness-95`}
          >
            <HiCheckCircle className="w-4 h-4 shrink-0" /> Recibo
          </a>
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            disabled={subiendo}
            aria-label="Cambiar el recibo"
            title="Cambiar el recibo"
            className="h-10 w-10 shrink-0 rounded-lg border border-linea dark:border-linea-dark bg-surface dark:bg-surface-dark text-suave dark:text-suave-dark hover:text-titulo dark:hover:text-titulo-dark inline-flex items-center justify-center"
          >
            <HiPencil className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setMenu((m) => !m)}
          disabled={subiendo}
          className={`${base} ${
            falta
              ? "border-duo-amarillo/60 bg-duo-amarillo-soft dark:bg-[var(--color-duo-amarillo-soft-dark)] text-duo-amarillo-sombra dark:text-duo-amarillo"
              : "border-linea dark:border-linea-dark bg-surface dark:bg-surface-dark text-titulo dark:text-titulo-dark"
          } hover:brightness-95 disabled:opacity-60`}
          title={falta ? "Se cobró por transferencia: subí el comprobante que mandó el cliente" : "Subí el recibo que mandó el cliente"}
        >
          <HiUpload className="w-4 h-4" />
          {subiendo ? "Subiendo…" : falta ? "Falta el recibo" : "Subir recibo"}
        </button>
      )}

      {menu && !subiendo ? (
        <div className="absolute right-0 bottom-full mb-1.5 z-20 w-52 rounded-xl border border-linea dark:border-linea-dark bg-card dark:bg-card-dark shadow-lg p-1.5 flex flex-col">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-[11px] font-medium text-suave dark:text-suave-dark">El recibo del cliente</span>
            <button type="button" onClick={() => setMenu(false)} aria-label="Cerrar" className="text-suave dark:text-suave-dark">
              <HiX className="w-3.5 h-3.5" />
            </button>
          </div>
          <button type="button" onClick={() => inputCamara.current?.click()}
            className="h-10 px-2 rounded-lg text-left text-sm text-titulo dark:text-titulo-dark hover:bg-surface dark:hover:bg-surface-dark inline-flex items-center gap-2">
            <HiCamera className="w-4 h-4 text-duo-azul" /> Sacar foto
          </button>
          <button type="button" onClick={() => inputArchivo.current?.click()}
            className="h-10 px-2 rounded-lg text-left text-sm text-titulo dark:text-titulo-dark hover:bg-surface dark:hover:bg-surface-dark inline-flex items-center gap-2">
            <HiDocumentText className="w-4 h-4 text-duo-azul" /> Elegir archivo (foto o PDF)
          </button>
        </div>
      ) : null}
    </div>
  );
}
