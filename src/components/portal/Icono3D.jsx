// src/components/portal/Icono3D.jsx
// 🎨 30/12/2026 (Franco eligió la opción 3 «3D»): los íconos del portal pasan de líneas finas
//    («insulsos») a íconos 3D de colores. Se entienden de un vistazo: el auto, la sirena, el billete.
//
//    · Son los Fluent Emoji 3D de Microsoft (licencia MIT, ver src/assets/iconos3d/LICENCIA.md).
//    · Son imágenes nuestras (no emojis del celular): se ven IGUAL en un iPhone y en un Samsung.
//    · 128 px, ~4 KB cada uno. Vite les pone un hash al nombre → el celular los guarda en caché.
//
//    Uso:  <Icono3D nombre="auto" size={30} />
//          <Icono3D nombre="pagos" apagado />   ← gris (pestaña que no está elegida)
//    Para agregar uno: dejá el PNG en src/assets/iconos3d/<nombre>.png y listo.

const ARCHIVOS = import.meta.glob("../../assets/iconos3d/*.png", { eager: true, import: "default" });

const ICONOS = Object.fromEntries(
  Object.entries(ARCHIVOS).map(([ruta, url]) => [ruta.split("/").pop().replace(".png", ""), url]),
);

export default function Icono3D({ nombre, size = 28, apagado = false, style }) {
  const src = ICONOS[nombre] || ICONOS.papeles;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      draggable={false}
      decoding="async"
      style={{
        width: size, height: size, display: "block", flexShrink: 0, objectFit: "contain",
        filter: apagado ? "grayscale(1)" : "none",
        opacity: apagado ? 0.5 : 1,
        transition: "filter .2s ease, opacity .2s ease",
        userSelect: "none", WebkitUserDrag: "none",
        ...style,
      }}
    />
  );
}

/** El ícono de cada tipo de seguro (antes IconoTipo con líneas). */
const POR_TIPO = {
  auto: "auto", moto: "moto", camioneta: "camioneta", camion: "camion", celular: "celular",
  vida: "vida", hogar: "hogar", bici: "bici", viaje: "viaje",
};

export function Icono3DTipo({ tipo, size = 30 }) {
  return <Icono3D nombre={POR_TIPO[tipo] || "auto"} size={size} />;
}
