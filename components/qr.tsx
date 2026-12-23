import qrcode from "qrcode-generator";

/** A real, scannable QR code of the ticket code, drawn as one SVG path. */
export function Qr({ text }: { text: string }) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const size = qr.getModuleCount();
  let path = "";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (qr.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
  return (
    <svg className="qr" viewBox={`-3 -3 ${size + 6} ${size + 6}`} role="img" aria-label={`QR ของตั๋ว ${text}`} shapeRendering="crispEdges">
      <path d={path} fill="#000" />
    </svg>
  );
}
