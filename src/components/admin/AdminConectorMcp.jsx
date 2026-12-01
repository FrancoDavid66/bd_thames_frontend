// src/components/admin/AdminConectorMcp.jsx
//
// 🔑 CONECTOR MCP (n8n) — claves fijas de SOLO LECTURA
// ────────────────────────────────────────────────────
// Para que un agente (n8n → WhatsApp) consulte THAMES sin usuario y contraseña.
//   · «Crear clave» → se ve UNA sola vez (tapada; «Copiar» la copia sin mostrarla).
//   · La clave solo puede: buscar_casos, ver_caso, buscar_clientes, buscar_polizas, ver_poliza.
//   · Vence a los 12 meses. «Revocar» la apaga al instante.
//   · «Probar» corre las 5 pruebas contra el conector (initialize, tools/list,
//     buscar siniestro, actualizar_caso → 403, sin clave → 401).
//   · «Registro» muestra cada uso: usuario, herramienta y fecha.
//
// Ej: Franco crea «n8n WhatsApp», toca Copiar y la pega en n8n (Bearer Auth). Listo.
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  HiKey, HiClipboardCopy, HiEye, HiEyeOff, HiBan, HiPlay, HiCheckCircle, HiXCircle,
  HiPlus, HiDocumentText, HiRefresh, HiExclamation,
} from "react-icons/hi";
import api from "../../services/api";

const INPUT =
  "w-full h-11 rounded-lg border border-linea dark:border-linea-dark bg-surface dark:bg-surface-dark " +
  "px-3 text-base sm:text-[14px] text-titulo dark:text-titulo-dark outline-none focus:border-oficina transition-colors";
const BTN =
  "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors disabled:opacity-50";

const fecha = (v) => (v ? new Date(v).toLocaleDateString("es-AR") : "—");
const fechaHora = (v) =>
  v ? new Date(v).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

async function copiar(texto, aviso = "Copiado") {
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    const t = document.createElement("textarea");
    t.value = texto;
    document.body.appendChild(t);
    t.select();
    document.execCommand("copy");
    t.remove();
  }
  toast.success(aviso);
}

// ─── Las 5 pruebas (el navegador habla directo con el conector) ───────────────
async function llamar(url, token, cuerpo) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "MCP-Protocol-Version": "2025-06-18",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(cuerpo) });
  let data = null;
  try { data = await r.json(); } catch { /* sin cuerpo */ }
  return { status: r.status, data };
}

function resultadoHerramienta(data) {
  const r = data?.result || {};
  let s = r.structuredContent;
  if (!s && r.content?.[0]?.text) {
    try { s = JSON.parse(r.content[0].text); } catch { s = { texto: r.content[0].text }; }
  }
  return { error: !!r.isError, datos: s?.result ?? s ?? {} };
}

async function correrPruebas(url, token, esperadas, texto) {
  const out = [];
  const paso = (nombre, ok, detalle) => out.push({ nombre, ok, detalle });
  try {
    const a = await llamar(url, token, {
      jsonrpc: "2.0", id: 1, method: "initialize",
      params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "THAMES Admin", version: "1" } },
    });
    paso("1. initialize con la clave", a.status === 200 && !!a.data?.result?.serverInfo,
      `HTTP ${a.status}${a.data?.result?.serverInfo ? ` · ${a.data.result.serverInfo.name}` : ""}`);

    const b = await llamar(url, token, { jsonrpc: "2.0", id: 2, method: "tools/list" });
    const nombres = (b.data?.result?.tools || []).map((t) => t.name);
    const iguales = nombres.length === esperadas.length && esperadas.every((n) => nombres.includes(n));
    paso("2. tools/list (solo sus herramientas)", b.status === 200 && iguales, `HTTP ${b.status} · ${nombres.length}: ${nombres.join(", ") || "—"}`);

    const c = await llamar(url, token, {
      jsonrpc: "2.0", id: 3, method: "tools/call",
      params: { name: "buscar_casos", arguments: { modulo: "siniestros", texto } },
    });
    const rc = resultadoHerramienta(c.data);
    const casos = rc.datos?.casos || [];
    paso(`3. buscar_casos(siniestros, «${texto}»)`, c.status === 200 && !rc.error,
      `HTTP ${c.status} · ${casos.length ? casos.slice(0, 5).map((x) => `#${x.id} ${x.cliente || x.persona || ""}`.trim()).join(" · ") : (rc.error ? JSON.stringify(rc.datos).slice(0, 120) : "sin resultados")}`);

    // Vista previa (sin confirmar): aunque no estuviera bloqueada, NO guardaría nada.
    const d = await llamar(url, token, {
      jsonrpc: "2.0", id: 4, method: "tools/call",
      params: { name: "actualizar_caso", arguments: { modulo: "siniestros", caso_id: casos[0]?.id || 1, nota: "prueba de bloqueo" } },
    });
    paso("4. actualizar_caso → tiene que dar 403", d.status === 403, `HTTP ${d.status}${d.data?.error?.message ? ` · ${d.data.error.message}` : ""}`);

    const e1 = await llamar(url, null, { jsonrpc: "2.0", id: 5, method: "tools/list" });
    const e2 = await llamar(url, "thm_clave_inventada_para_probar_000000", { jsonrpc: "2.0", id: 6, method: "tools/list" });
    paso("5. sin clave / clave inválida → 401", e1.status === 401 && e2.status === 401, `sin clave: HTTP ${e1.status} · inválida: HTTP ${e2.status}`);
  } catch (err) {
    paso("No se pudo hablar con el conector", false, String(err?.message || err));
  }
  return out;
}

// ─── Pantalla ────────────────────────────────────────────────────────────────
export default function AdminConectorMcp() {
  const [info, setInfo] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [creando, setCreando] = useState(false);
  const [form, setForm] = useState(null); // { nombre, herramientas: [] }
  const [nueva, setNueva] = useState(null); // { token, ...clave } — solo en memoria
  const [ver, setVer] = useState(false);
  const [aRevocar, setARevocar] = useState(null);
  const [registro, setRegistro] = useState(null); // { clave, usos }
  const [pruebas, setPruebas] = useState(null);
  const [probando, setProbando] = useState(false);
  const [tokenPrueba, setTokenPrueba] = useState("");
  const [textoPrueba, setTextoPrueba] = useState("Campos");

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const { data } = await api.get("mcp/claves/");
      setInfo(data);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "No se pudieron cargar las claves");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const crear = async () => {
    setCreando(true);
    try {
      const { data } = await api.post("mcp/claves/", { nombre: form.nombre, herramientas: form.herramientas });
      setNueva(data);
      setVer(false);
      setForm(null);
      setPruebas(null);
      cargar();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "No se pudo crear la clave");
    } finally {
      setCreando(false);
    }
  };

  const revocar = async (c) => {
    try {
      await api.post(`mcp/claves/${c.id}/revocar/`);
      toast.success(`Clave «${c.nombre}» revocada`);
      setARevocar(null);
      if (nueva?.id === c.id) setNueva(null);
      cargar();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "No se pudo revocar");
    }
  };

  const abrirRegistro = async (c) => {
    try {
      const { data } = await api.get(`mcp/claves/${c.id}/usos/`, { params: { limite: 100 } });
      setRegistro({ clave: c, usos: data.usos || [] });
    } catch {
      toast.error("No se pudo cargar el registro");
    }
  };

  const probar = async (token, herramientas) => {
    if (!token?.startsWith("thm_")) {
      toast.error("Pegá una clave que empiece con thm_");
      return;
    }
    setProbando(true);
    setPruebas(null);
    const res = await correrPruebas(info.url_mcp, token, herramientas || info.herramientas_default, textoPrueba.trim() || "Campos");
    setPruebas(res);
    setProbando(false);
    cargar();
  };

  if (cargando && !info) {
    return (
      <div className="flex justify-center py-12">
        <span className="h-7 w-7 animate-spin rounded-full border-2 border-linea dark:border-linea-dark border-t-oficina" />
      </div>
    );
  }
  if (!info) return null;

  const claves = info.claves || [];

  return (
    <div className="space-y-5">
      {/* URL + cómo se carga en n8n */}
      <div className="rounded-xl border border-linea dark:border-linea-dark bg-card dark:bg-card-dark p-5">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-titulo dark:text-titulo-dark">
          <HiKey className="text-oficina" /> Conector MCP para n8n (solo lectura)
        </div>
        <p className="mt-1.5 text-[13px] leading-relaxed text-suave dark:text-suave-dark">
          En n8n: nodo <b>MCP Client Tool</b> → Server Transport <b>HTTP Streamable</b> → Authentication <b>Bearer Auth</b> → pegá la clave como token.
          La clave solo puede <b>mirar</b> siniestros, trámites, casos, clientes y pólizas. Máximo {info.limite_por_minuto} pedidos por minuto.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <code className="flex-1 truncate rounded-lg bg-surface dark:bg-surface-dark px-3 py-2.5 text-[13px] text-titulo dark:text-titulo-dark">
            {info.url_mcp}
          </code>
          <button onClick={() => copiar(info.url_mcp, "URL copiada")} className={`${BTN} border border-linea dark:border-linea-dark text-titulo dark:text-titulo-dark hover:bg-surface dark:hover:bg-surface-dark`}>
            <HiClipboardCopy /> Copiar URL
          </button>
        </div>
      </div>

      {/* Clave recién creada (una sola vez) */}
      {nueva && (
        <div className="rounded-xl border-2 border-oficina bg-card dark:bg-card-dark p-5" id="mcp-clave-nueva">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-titulo dark:text-titulo-dark">
            <HiExclamation className="text-oficina" /> Clave «{nueva.nombre}» creada — copiala ahora
          </div>
          <p className="mt-1 text-[12.5px] text-suave dark:text-suave-dark">
            No se puede volver a ver. Si la perdés, creá otra y revocá esta. Vence el {fecha(nueva.vence_en)}.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <code className="flex-1 break-all rounded-lg bg-surface dark:bg-surface-dark px-3 py-2.5 text-[13px] text-titulo dark:text-titulo-dark">
              {ver ? nueva.token : `${nueva.prefijo}${"•".repeat(24)}`}
            </code>
            <div className="flex gap-2">
              <button onClick={() => copiar(nueva.token, "Clave copiada: pegala en n8n")} className={`${BTN} flex-1 bg-oficina text-white hover:brightness-110`}>
                <HiClipboardCopy /> Copiar
              </button>
              <button onClick={() => setVer((v) => !v)} className={`${BTN} border border-linea dark:border-linea-dark text-titulo dark:text-titulo-dark`} title={ver ? "Tapar" : "Mostrar"}>
                {ver ? <HiEyeOff /> : <HiEye />}
              </button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => probar(nueva.token, nueva.herramientas)} disabled={probando} className={`${BTN} bg-[var(--color-ingreso)] text-white`} id="mcp-probar-nueva">
              {probando ? <HiRefresh className="animate-spin" /> : <HiPlay />} Probar las 5 pruebas
            </button>
            <button onClick={() => { setNueva(null); setPruebas(null); }} className={`${BTN} border border-linea dark:border-linea-dark text-suave dark:text-suave-dark`}>
              Ya la copié, ocultar
            </button>
          </div>
        </div>
      )}

      {/* Resultado de las pruebas */}
      {pruebas && (
        <div className="rounded-xl border border-linea dark:border-linea-dark bg-card dark:bg-card-dark p-5" id="mcp-resultado-pruebas">
          <div className="mb-3 text-[14px] font-semibold text-titulo dark:text-titulo-dark">
            Pruebas: {pruebas.filter((p) => p.ok).length} de {pruebas.length} bien
          </div>
          <ul className="space-y-2">
            {pruebas.map((p) => (
              <li key={p.nombre} className="flex items-start gap-2 text-[13px]">
                {p.ok ? <HiCheckCircle className="mt-0.5 shrink-0 text-[var(--color-ingreso)]" /> : <HiXCircle className="mt-0.5 shrink-0 text-[var(--color-egreso)]" />}
                <div>
                  <div className="font-medium text-titulo dark:text-titulo-dark">{p.nombre}</div>
                  <div className="text-suave dark:text-suave-dark break-all">{p.detalle}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Crear */}
      <div className="rounded-xl border border-linea dark:border-linea-dark bg-card dark:bg-card-dark p-5">
        {!form ? (
          <button
            onClick={() => setForm({ nombre: "n8n WhatsApp", herramientas: info.herramientas_default })}
            className={`${BTN} w-full sm:w-auto bg-oficina text-white hover:brightness-110`}
            id="mcp-crear"
          >
            <HiPlus /> Crear clave para n8n
          </button>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-[12px] text-suave dark:text-suave-dark">Nombre (para qué es)</label>
              <input className={INPUT} value={form.nombre} maxLength={100} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            </div>
            <div>
              <div className="mb-1.5 text-[12px] text-suave dark:text-suave-dark">
                Herramientas (todas de lectura) · usuario <b>{info.usuario_default}</b> · vence en 12 meses
              </div>
              <div className="flex flex-wrap gap-2">
                {info.herramientas_disponibles.map((h) => {
                  const on = form.herramientas.includes(h);
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setForm({ ...form, herramientas: on ? form.herramientas.filter((x) => x !== h) : [...form.herramientas, h] })}
                      className={`rounded-full px-3 py-1.5 text-[12.5px] font-medium ${on ? "bg-oficina text-white" : "border border-linea dark:border-linea-dark text-suave dark:text-suave-dark"}`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={crear} disabled={creando || !form.herramientas.length} className={`${BTN} bg-oficina text-white hover:brightness-110`} id="mcp-crear-confirmar">
                {creando ? <HiRefresh className="animate-spin" /> : <HiKey />} Crear clave
              </button>
              <button onClick={() => setForm(null)} className={`${BTN} border border-linea dark:border-linea-dark text-suave dark:text-suave-dark`}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Lista */}
      <div className="rounded-xl border border-linea dark:border-linea-dark bg-card dark:bg-card-dark">
        <div className="flex items-center justify-between px-5 pt-4 text-[14px] font-semibold text-titulo dark:text-titulo-dark">
          Claves
          <button onClick={cargar} className="text-suave dark:text-suave-dark hover:text-titulo" title="Actualizar"><HiRefresh /></button>
        </div>
        {claves.length === 0 ? (
          <p className="px-5 py-6 text-[13px] text-suave dark:text-suave-dark">Todavía no hay claves.</p>
        ) : (
          <div className="divide-y divide-linea dark:divide-linea-dark">
            {claves.map((c) => (
              <div key={c.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-medium text-titulo dark:text-titulo-dark">{c.nombre}</span>
                  <code className="text-[12px] text-suave dark:text-suave-dark">{c.prefijo}…</code>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    c.estado === "ACTIVA" ? "bg-[var(--color-ingreso)] text-white" : "bg-surface dark:bg-surface-dark text-suave dark:text-suave-dark"
                  }`}>{c.estado}</span>
                </div>
                <div className="mt-1 text-[12.5px] text-suave dark:text-suave-dark">
                  {c.usuario} · creada {fecha(c.creada_en)}{c.creada_por ? ` por ${c.creada_por}` : ""} · vence {fecha(c.vence_en)}
                  {c.revocada_en ? ` · revocada ${fecha(c.revocada_en)}` : ""} · último uso {fechaHora(c.ultimo_uso_en)} · {c.usos_24h ?? 0} usos en 24 h
                </div>
                <div className="mt-1 text-[12px] text-suave dark:text-suave-dark">{(c.herramientas || []).join(", ")}</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button onClick={() => abrirRegistro(c)} className={`${BTN} border border-linea dark:border-linea-dark text-titulo dark:text-titulo-dark`}>
                    <HiDocumentText /> Registro
                  </button>
                  {c.estado === "ACTIVA" && (aRevocar === c.id ? (
                    <>
                      <button onClick={() => revocar(c)} className={`${BTN} bg-[var(--color-egreso)] text-white`}><HiBan /> Sí, revocar</button>
                      <button onClick={() => setARevocar(null)} className={`${BTN} border border-linea dark:border-linea-dark text-suave dark:text-suave-dark`}>No</button>
                    </>
                  ) : (
                    <button onClick={() => setARevocar(c.id)} className={`${BTN} border border-[var(--color-egreso)] text-[var(--color-egreso)]`}>
                      <HiBan /> Revocar
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Probar una clave que ya tenés (ej. la que pegaste en n8n) */}
      <div className="rounded-xl border border-linea dark:border-linea-dark bg-card dark:bg-card-dark p-5">
        <div className="text-[14px] font-semibold text-titulo dark:text-titulo-dark">Probar una clave</div>
        <p className="mt-1 text-[12.5px] text-suave dark:text-suave-dark">Pegala acá (no se guarda): corre las 5 pruebas contra el conector.</p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_180px_auto]">
          <input type="password" autoComplete="off" placeholder="thm_…" className={INPUT} value={tokenPrueba} onChange={(e) => setTokenPrueba(e.target.value.trim())} />
          <input className={INPUT} value={textoPrueba} onChange={(e) => setTextoPrueba(e.target.value)} title="Siniestro a buscar en la prueba 3" />
          <button onClick={() => probar(tokenPrueba)} disabled={probando || !tokenPrueba} className={`${BTN} bg-[var(--color-ingreso)] text-white`}>
            {probando ? <HiRefresh className="animate-spin" /> : <HiPlay />} Probar
          </button>
        </div>
      </div>

      {/* Registro de usos */}
      {registro && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setRegistro(null)}>
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-card dark:bg-card-dark p-5 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <div className="text-[15px] font-semibold text-titulo dark:text-titulo-dark">Registro · {registro.clave.nombre}</div>
              <button onClick={() => setRegistro(null)} className="text-suave dark:text-suave-dark">Cerrar</button>
            </div>
            {registro.usos.length === 0 ? (
              <p className="text-[13px] text-suave dark:text-suave-dark">Sin usos todavía.</p>
            ) : (
              <table className="w-full text-left text-[12.5px]">
                <thead className="text-suave dark:text-suave-dark">
                  <tr><th className="py-1.5 pr-2">Fecha</th><th className="pr-2">Usuario</th><th className="pr-2">Herramienta</th><th className="pr-2">Resultado</th><th>Pedido</th></tr>
                </thead>
                <tbody className="text-titulo dark:text-titulo-dark">
                  {registro.usos.map((u, i) => (
                    <tr key={i} className="border-t border-linea dark:border-linea-dark align-top">
                      <td className="py-1.5 pr-2 whitespace-nowrap">{fechaHora(u.fecha)}</td>
                      <td className="pr-2">{u.usuario}</td>
                      <td className="pr-2">{u.herramienta}</td>
                      <td className={`pr-2 font-medium ${u.resultado === "OK" ? "text-[var(--color-ingreso)]" : "text-[var(--color-egreso)]"}`}>{u.resultado}</td>
                      <td className="break-all text-suave dark:text-suave-dark">{u.argumentos}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
