// Flat gig-poster drawings, drawn in code so the site ships no photos of real artists.
import type { ReactNode } from "react";
import type { ArtKey } from "@/lib/concerts";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const wave = (y: number) => `M0 ${y}Q45 ${y - 20} 90 ${y}T180 ${y}T270 ${y}T360 ${y}V240H0z`;
const Bg = ({ fill }: { fill: string }) => <rect width="360" height="240" fill={fill} />;

const ART: Record<ArtKey, () => ReactNode> = {
  rain: () => <>
    <Bg fill="#a9dcf3" /><circle cx="270" cy="80" r="46" fill="#ffd02b" />
    {range(9).map((i) => <path key={i} d={`M${20 + i * 38} ${20 + ((i * 13) % 50)}l-12 44h7l12-44z`} fill="#fff" />)}
    <path d="M0 240V170Q60 110 130 150T270 140T360 120V240z" fill="#d42a1e" /><path d="M0 240V200Q90 160 190 195T360 175V240z" fill="#8e1610" />
  </>,
  khaen: () => <>
    <Bg fill="#ffd02b" />
    {range(8).map((i) => {
      const h = 200 - Math.abs(i - 3) * 22;
      const at = { x: 86 + i * 25, y: 18 + Math.round((200 - h) / 3), height: h };
      return <g key={i}><rect {...at} width="20" rx="5" fill={i % 2 ? "#d42a1e" : "#a81a11"} /><rect {...at} width="6" rx="3" fill="#ff7566" /></g>;
    })}
    <rect x="66" y="128" width="232" height="38" rx="19" fill="#241012" /><circle cx="182" cy="147" r="9" fill="#ffd02b" />
  </>,
  sea: () => <>
    <Bg fill="#ff9a76" /><circle cx="180" cy="130" r="68" fill="#fff3c4" />
    {["#62c4d8", "#2f9fba", "#187a96", "#0f5870"].map((fill, i) => <path key={fill} d={wave(135 + i * 27)} fill={fill} />)}
    <path d="M250 142h52l-10 18h-34z" fill="#fff" /><path d="M274 138V84l30 50z" fill="#d42a1e" />
  </>,
  piano: () => <>
    <Bg fill="#1f4a63" /><circle cx="250" cy="78" r="52" fill="#fff3c4" /><circle cx="232" cy="68" r="44" fill="#1f4a63" />
    {range(9).map((i) => <rect key={i} x={i * 40 + 1} y="150" width="38" height="90" fill="#fff" />)}
    {[0, 1, 3, 4, 5, 7].map((i) => <rect key={i} x={i * 40 + 28} y="150" width="24" height="54" rx="3" fill="#241012" />)}
  </>,
  sax: () => <>
    <Bg fill="#d42a1e" /><path d="M0 0H120L60 240H0z" fill="#a81a11" />
    <path d="M206 26q12-8 20 2l-8 12q34 60 26 112q-8 62-62 62q-50 0-54-46l-22-8 4-12q50-6 54 34q4 14 18 14q22 0 24-44q2-50-18-104z" fill="#ffd02b" />
    <path d="M218 40q34 60 26 112q-8 62-62 62q44-12 48-64q2-50-20-100z" fill="#d99a00" />
    {[70, 98, 126].map((y) => <circle key={y} cx="218" cy={y} r="8" fill="#fff3c4" />)}
    <path d="M206 26l-46-6-4 9 52 9z" fill="#241012" />
  </>,
  tape: () => <>
    <Bg fill="#f7b5c6" /><rect x="40" y="52" width="280" height="150" rx="14" fill="#241012" /><rect x="58" y="68" width="244" height="84" rx="8" fill="#ffd02b" />
    <rect x="96" y="92" width="168" height="40" rx="20" fill="#fff" />
    {[122, 238].map((x) => <g key={x}><circle cx={x} cy="112" r="15" fill="#241012" /><circle cx={x} cy="112" r="6" fill="#f7b5c6" /></g>)}
    <path d="M96 202l14-34h140l14 34z" fill="#5a3437" /><rect x="74" y="78" width="212" height="6" fill="#d42a1e" />
  </>,
};

export function Poster({ art, name }: { art: ArtKey; name: string }) {
  return <svg viewBox="0 0 360 240" role="img" aria-label={`ภาพโปสเตอร์ ${name}`}>{ART[art]()}</svg>;
}

function CrowdRow({ y, r, fill, step }: { y: number; r: number; fill: string; step: number }) {
  return <g fill={fill}>{range(60).map((n) => {
    const i = n - 34;
    const x = i * step + (i & 3) * 5;
    const top = y + (((i + 99) * 7) % 11);
    return <g key={i}>
      <circle cx={x} cy={top} r={r * 0.62} /><path d={`M${x - r} 420V${top + r}q${r}-${r * 0.8} ${r * 2} 0V420z`} />
      {i & 1 ? <path d={`M${x + r * 0.5} ${top + r}l${8 + (i & 3) * 3} ${-r * 2.5}h${r * 0.4}l-6 ${r * 2.6}z`} /> : null}
    </g>;
  })}</g>;
}

export function StageScene() {
  return (
    <svg viewBox="0 0 550 410" role="img" aria-label="นักร้องชุดเหลืองชูแขนบนเวที มีผู้ชมอยู่ด้านหน้า">
      {[[110, -34], [210, -12], [340, 14], [440, 36]].map(([x, k], i) => <path key={x} d={`M${x - 6} 34h12L${x + k * 6 + 62} 330H${x + k * 6 - 62}z`} fill={i % 2 ? "#f0836b" : "#ea5a45"} />)}
      <rect x="40" y="20" width="470" height="16" fill="#6d100a" />
      {[110, 210, 340, 440].map((x) => <g key={x}><rect x={x - 14} y="28" width="28" height="22" rx="5" fill="#241012" /><rect x={x - 9} y="48" width="18" height="5" fill="#ffd02b" /></g>)}
      {[50, 430].map((x) => <g key={x}><rect x={x} y="140" width="70" height="170" rx="4" fill="#6d100a" />
        {[178, 232, 282].map((y) => <g key={y}><circle cx={x + 35} cy={y} r="24" fill="#3c0906" /><circle cx={x + 35} cy={y} r="10" fill="#a81a11" /></g>)}</g>)}
      <rect x="20" y="306" width="510" height="30" fill="#a9dcf3" /><rect x="20" y="306" width="510" height="6" fill="#e6f6fd" />
      <rect x="306" y="176" width="5" height="130" fill="#241012" /><path d="M286 306h46l-8-7h-30z" fill="#241012" /><path d="M298 168l22-10 5 10-22 11z" fill="#241012" /><circle cx="322" cy="162" r="8" fill="#ffd02b" />
      <path d="M254 186q26-8 38 6l10 60 14 54h-82l16-60z" fill="#ffd02b" /><path d="M276 184q12 0 16 8l10 60 14 54h-30z" fill="#e0a400" />
      <path d="M256 190L214 120l12-8 48 66z" fill="#7a3b24" /><circle cx="217" cy="112" r="9" fill="#7a3b24" /><path d="M286 192l26-22 7 8-28 34z" fill="#7a3b24" /><circle cx="272" cy="158" r="23" fill="#7a3b24" />
      <path d="M248 166q-8-38 26-36q28 2 22 26q-22 2-30-10q-2 34-12 44q-8-8-6-24z" fill="#241012" />
      <CrowdRow y={352} r={20} fill="#8e1610" step={45.8} /><CrowdRow y={384} r={25} fill="#4a0b07" step={55} />
    </svg>
  );
}
