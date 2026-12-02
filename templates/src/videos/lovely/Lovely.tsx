// "Lovely": a história da música com palavras próprias (formato Música Contada).
// Tudo em SVG 2D chapado: bonecos de cabeça de feijão, contorno escuro, texto em 3 camadas.
import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export const FPS = 30;
export const LOVELY_FRAMES = 56 * FPS;
const s = (sec: number) => Math.round(sec * FPS);
const INK = "#1c1420";
const FONT = "'Segoe UI', 'Arial Black', Arial, sans-serif";

// ---------- tempos (segundos) ----------
const SCENES0: [number, number][] = [
  [0, 4.5], [4.5, 8], [8, 12.5], [12.5, 18], [18, 23], [23, 28], [28, 33], [33, 39.5], [39.5, 45], [45, 51], [51, 56],
];
const LABELS0: [number, number, string][] = [
  [0.4, 4.5, "TODA NOITE."], [4.6, 8, "TÁ TUDO BEM?"], [11, 12.5, "MENTIRA."], [12.8, 18, "PRESA."],
  [18.3, 23, "SEM SAÍDA."], [23.3, 28, "DO OUTRO LADO."], [28.3, 33, "ELE TAMBÉM."], [33.3, 39.5, "LOVELY = “LINDO”."],
  [39.8, 42.4, "VOCÊ TAMBÉM?"], [42.5, 45, "TAMBÉM."], [45.3, 51, "JUNTOS."], [51.4, 56, "E VOCÊ?"],
];
const SUBS0: [number, string][] = [
  [0.3, "Toda noite,"], [1.5, "ela some"], [2.6, "dentro do próprio quarto."],
  [4.6, "O celular vibra:"], [6.2, "alguém perguntando dela."],
  [8.3, "Ela responde"], [9.6, "o de sempre:"], [11, "“tô ótima”."],
  [12.6, "Só que o quarto"], [14, "parece ficar menor"], [15.6, "a cada noite."],
  [18.2, "Ela queria sair,"], [19.8, "mas nem sabe"], [21.2, "pra onde iria."],
  [23.2, "Na janela da frente,"], [25, "tem alguém"], [26.3, "igualzinho a ela."],
  [28.2, "Ele também"], [29.6, "responde todo mundo"], [31.2, "com “tô bem”."],
  [33.3, "O nome da música"], [35, "é uma ironia:"], [36.5, "“que lindo”"], [37.8, "ficar preso assim."],
  [39.6, "Então ela arrisca"], [41, "uma pergunta no vidro."], [42.5, "Ele responde na hora."],
  [45.2, "A tristeza"], [46.4, "não foi embora."], [47.9, "Mas agora,"], [49.2, "são dois aguentando."],
  [51.3, "E você?"], [52.8, "Tem alguém"], [54, "na janela da frente?"],
];

// ---------- utilidades ----------
const ease = Easing.inOut(Easing.cubic);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const blinkAt = (t: number, seed: number) => {
  const period = 62 + ((seed * 29) % 41);
  return (t + seed * 17) % period < 4;
};

// Câmera: foca um ponto (x, y) do desenho 1080x1920 com zoom k. Chaves em segundos locais da cena.
type K = { t: number; x: number; y: number; k: number };
const camAt = (keys: K[], sec: number) => {
  if (sec <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (sec <= b.t) {
      const e = ease((sec - a.t) / (b.t - a.t));
      return { t: sec, x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), k: lerp(a.k, b.k, e) };
    }
  }
  return keys[keys.length - 1];
};
const Cam: React.FC<{ keys: K[]; children: React.ReactNode; shake?: number }> = ({ keys, children, shake = 0 }) => {
  const f = useCurrentFrame();
  const c0 = camAt(keys, f / FPS);
  // nunca mostra fora do desenho
  const c = { ...c0, x: Math.min(1080 - 540 / c0.k, Math.max(540 / c0.k, c0.x)), y: Math.min(1920 - 960 / c0.k, Math.max(960 / c0.k, c0.y)) };
  const sx = shake ? Math.sin(f * 2.1) * shake : 0;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 1080, height: 1920, transformOrigin: "0 0",
        transform: `translate(${540 - c.x * c.k + sx}px, ${960 - c.y * c.k}px) scale(${c.k})` }}>
        {children}
      </div>
    </AbsoluteFill>
  );
};
const Stage: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = "#000" }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ background: bg, display: "block" }}>
    <defs>
      <linearGradient id="night" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#10143a" /><stop offset="1" stopColor="#2c2f6e" />
      </linearGradient>
      <radialGradient id="lampGlow"><stop offset="0" stopColor="#ffcf7a" stopOpacity="0.55" /><stop offset="1" stopColor="#ffcf7a" stopOpacity="0" /></radialGradient>
      <radialGradient id="phoneGlow"><stop offset="0" stopColor="#8fc3ff" stopOpacity="0.45" /><stop offset="1" stopColor="#8fc3ff" stopOpacity="0" /></radialGradient>
      <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75"><stop offset="0.45" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#05030f" stopOpacity="1" /></radialGradient>
      <radialGradient id="warmWin"><stop offset="0" stopColor="#ffd98a" /><stop offset="1" stopColor="#e89a4a" /></radialGradient>
      <radialGradient id="coolWin"><stop offset="0" stopColor="#8aa2e0" /><stop offset="1" stopColor="#4d5fa8" /></radialGradient>
    </defs>
    {children}
  </svg>
);

// ---------- chuva ----------
const Rain: React.FC<{ t: number; x: number; y: number; w: number; h: number; n?: number; op?: number }> = ({ t, x, y, w, h, n = 40, op = 0.55 }) => (
  <g opacity={op}>
    {Array.from({ length: n }, (_, i) => {
      const rx = x + ((i * 97.3) % w);
      const len = 26 + (i % 5) * 6;
      const ry = y + (((i * 151.7) + t * (22 + (i % 4) * 3)) % (h + len)) - len;
      return <line key={i} x1={rx} y1={ry} x2={rx - 6} y2={ry + len} stroke="#b9c8ff" strokeWidth={3} strokeLinecap="round" />;
    })}
  </g>
);

// ---------- bonecos ----------
type Face = "sad" | "worried" | "neutral" | "smile" | "shock";
type Look = { hair: "bob" | "beanie"; skin: string; coat: string; hairCol: string; accent: string; seed: number };
const LIA: Look = { hair: "bob", skin: "#f2c9a0", coat: "#cf9a3e", hairCol: "#5a3326", accent: "#8e2f46", seed: 1 };
const TEO: Look = { hair: "beanie", skin: "#e3b48a", coat: "#4b5263", hairCol: "#2a1d1a", accent: "#2f8f8a", seed: 2 };
type P = [number, number];

const Bean: React.FC<{
  look: Look; face: Face; t: number; x: number; y: number; sc: number;
  armL?: P; armR?: P; lookX?: number; tear?: boolean; walk?: number; flip?: boolean; prop?: React.ReactNode; phone?: boolean;
}> = ({ look, face, t, x, y, sc, armL = [-74, -108], armR = [74, -108], lookX = 0, tear, walk = 0, flip, prop, phone }) => {
  const breath = 1 + 0.012 * Math.sin(t / 16 + look.seed);
  const blink = blinkAt(t, look.seed);
  const lw = walk ? Math.sin(t * 0.45) * 14 * walk : 0;
  const bob = walk ? Math.abs(Math.sin(t * 0.45)) * -8 * walk : 0;
  const ex = lookX;
  const eyeY = -292;
  const arm = (sh: P, h: P) => {
    const mx = (sh[0] + h[0]) / 2 + (h[0] > 0 ? 10 : -10);
    const my = (sh[1] + h[1]) / 2 + 8;
    return (
      <g>
        <path d={`M${sh[0]},${sh[1]} Q${mx},${my} ${h[0]},${h[1]}`} fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
        <circle cx={h[0]} cy={h[1]} r={12} fill={look.skin} stroke={INK} strokeWidth={6} />
      </g>
    );
  };
  return (
    <g transform={`translate(${x},${y + bob * sc}) scale(${flip ? -sc : sc},${sc})`}>
      <ellipse cx={0} cy={0} rx={70} ry={12} fill="#000" opacity={0.25} />
      <g transform={`scale(1,${breath})`}>
        {/* pernas */}
        <line x1={-24} y1={-62} x2={-26 + lw} y2={-10} stroke={INK} strokeWidth={10} strokeLinecap="round" />
        <line x1={24} y1={-62} x2={26 - lw} y2={-10} stroke={INK} strokeWidth={10} strokeLinecap="round" />
        <ellipse cx={-32 + lw} cy={-8} rx={22} ry={11} fill="#f1ede4" stroke={INK} strokeWidth={6} />
        <ellipse cx={32 - lw} cy={-8} rx={22} ry={11} fill="#f1ede4" stroke={INK} strokeWidth={6} />
        {/* cabelo de trás */}
        {look.hair === "bob" && <rect x={-90} y={-372} width={180} height={168} rx={74} fill={look.hairCol} stroke={INK} strokeWidth={7} />}
        {/* corpo */}
        <rect x={-64} y={-234} width={128} height={182} rx={60} fill={look.coat} stroke={INK} strokeWidth={8} />
        {look.hair === "bob" ? (
          <g>
            <circle cx={0} cy={-150} r={6} fill={INK} /><circle cx={0} cy={-115} r={6} fill={INK} />
            <path d="M-58,-228 Q0,-196 58,-228 L56,-206 Q0,-176 -56,-206 Z" fill={look.accent} stroke={INK} strokeWidth={6} />
            <rect x={22} y={-214} width={24} height={70} rx={8} fill={look.accent} stroke={INK} strokeWidth={6} />
          </g>
        ) : (
          <g>
            <path d="M-40,-232 Q0,-200 40,-232" fill="none" stroke={INK} strokeWidth={6} />
            <line x1={-14} y1={-214} x2={-16} y2={-176} stroke="#d9dde6" strokeWidth={5} strokeLinecap="round" />
            <line x1={14} y1={-214} x2={16} y2={-176} stroke="#d9dde6" strokeWidth={5} strokeLinecap="round" />
            <rect x={-38} y={-140} width={76} height={34} rx={12} fill="none" stroke={INK} strokeWidth={5} opacity={0.6} />
          </g>
        )}
        {/* cabeça */}
        <ellipse cx={0} cy={-300} rx={78} ry={74} fill={look.skin} stroke={INK} strokeWidth={8} />
        {look.hair === "bob" ? (
          <path d="M-82,-296 C-86,-402 86,-402 82,-296 C60,-330 18,-338 -6,-326 C-30,-338 -64,-326 -82,-296 Z" fill={look.hairCol} stroke={INK} strokeWidth={7} />
        ) : (
          <g>
            <path d="M-80,-318 C-82,-414 82,-414 80,-318 Z" fill={look.accent} stroke={INK} strokeWidth={7} />
            <rect x={-86} y={-334} width={172} height={28} rx={12} fill="#256f6b" stroke={INK} strokeWidth={7} />
            <circle cx={0} cy={-404} r={14} fill={look.accent} stroke={INK} strokeWidth={6} />
          </g>
        )}
        {/* rosto */}
        <g transform={`translate(${ex},0)`}>
          {face === "shock" ? (
            <g>
              <circle cx={-26} cy={eyeY} r={17} fill="#fff" stroke={INK} strokeWidth={5} />
              <circle cx={26} cy={eyeY} r={17} fill="#fff" stroke={INK} strokeWidth={5} />
              <circle cx={-24} cy={eyeY} r={6} fill={INK} /><circle cx={28} cy={eyeY} r={6} fill={INK} />
              <ellipse cx={0} cy={-258} rx={10} ry={13} fill="#4a1f2a" stroke={INK} strokeWidth={4} />
            </g>
          ) : (
            <g>
              {blink ? (
                <g stroke={INK} strokeWidth={5} strokeLinecap="round">
                  <line x1={-34} y1={eyeY} x2={-18} y2={eyeY} /><line x1={18} y1={eyeY} x2={34} y2={eyeY} />
                </g>
              ) : face === "smile" ? (
                <g fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round">
                  <path d={`M-35,${eyeY + 3} Q-26,${eyeY - 8} -17,${eyeY + 3}`} /><path d={`M17,${eyeY + 3} Q26,${eyeY - 8} 35,${eyeY + 3}`} />
                </g>
              ) : (
                <g fill={INK}><circle cx={-26} cy={eyeY} r={7} /><circle cx={26} cy={eyeY} r={7} /></g>
              )}
              {(face === "sad" || face === "worried") && (
                <g stroke={INK} strokeWidth={5} strokeLinecap="round">
                  <line x1={-44} y1={-312} x2={-14} y2={face === "worried" ? -326 : -320} />
                  <line x1={44} y1={-312} x2={14} y2={face === "worried" ? -326 : -320} />
                </g>
              )}
              {face === "sad" && <path d="M-15,-258 Q0,-270 15,-258" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />}
              {face === "worried" && <path d="M-14,-260 Q-7,-266 0,-260 Q7,-254 14,-260" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />}
              {face === "neutral" && <line x1={-12} y1={-262} x2={12} y2={-262} stroke={INK} strokeWidth={5} strokeLinecap="round" />}
              {face === "smile" && <path d="M-16,-266 Q0,-250 16,-266" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />}
              {tear && (
                <path transform={`translate(-30,${-276 + ((t * 1.3) % 40)})`} d="M0,-10 C6,0 8,6 0,10 C-8,6 -6,0 0,-10 Z" fill="#7fc0ee" stroke={INK} strokeWidth={3}
                  opacity={1 - ((t * 1.3) % 40) / 40} />
              )}
            </g>
          )}
        </g>
        {/* braços */}
        {phone && (
          <g>
            <circle cx={0} cy={-200} r={120} fill="url(#phoneGlow)" />
            <rect x={-26} y={-222} width={52} height={86} rx={10} fill="#141820" stroke={INK} strokeWidth={6} />
            <rect x={-19} y={-214} width={38} height={68} rx={6} fill="#9fd0ff" />
          </g>
        )}
        {arm([-58, -204], armL)}
        {arm([58, -204], armR)}
        {prop}
      </g>
    </g>
  );
};

// ---------- cenários ----------
const Frame: React.FC<{ x: number; y: number; w: number; h: number; children?: React.ReactNode }> = ({ x, y, w, h, children }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill="#f3ead8" stroke={INK} strokeWidth={8} />
    {children}
  </g>
);

const LiaRoom: React.FC<{ t: number; squeeze?: number; rain?: boolean }> = ({ t, squeeze = 0, rain = true }) => (
  <g>
    <rect width={1080} height={1210} fill="#3a3d8c" />
    {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 130 + 40} y={0} width={4} height={1200} fill="#34377f" />)}
    <rect y={1200} width={1080} height={720} fill="#4b2c34" />
    {Array.from({ length: 8 }, (_, i) => <line key={i} x1={0} y1={1260 + i * 85} x2={1080} y2={1260 + i * 85} stroke="#3b2129" strokeWidth={5} />)}
    <rect y={1186} width={1080} height={26} fill="#2a1d2a" />
    {/* quadros */}
    <Frame x={150} y={330} w={200} h={240}>
      <polygon points="172,545 232,430 292,545" fill="#4f7cc0" stroke={INK} strokeWidth={4} />
      <polygon points="224,545 282,462 330,545" fill="#d97a4a" stroke={INK} strokeWidth={4} />
    </Frame>
    <Frame x={395} y={390} w={140} h={170}>
      <rect x={418} y={415} width={94} height={26} fill="#e2b33c" /><rect x={418} y={460} width={94} height={26} fill="#3f8f7a" /><rect x={418} y={505} width={94} height={26} fill="#b5455b" />
    </Frame>
    {/* janela */}
    <rect x={700} y={400} width={310} height={600} fill="#2b1d1d" stroke={INK} strokeWidth={8} />
    <rect x={720} y={420} width={270} height={560} fill="url(#night)" />
    <g>
      <rect x={720} y={760} width={90} height={220} fill="#151a33" /><rect x={820} y={700} width={80} height={280} fill="#12162c" /><rect x={905} y={790} width={85} height={190} fill="#171c38" />
      {[[740, 790], [770, 840], [840, 730], [860, 800], [925, 820], [950, 880]].map(([a, b], i) => <rect key={i} x={a} y={b} width={14} height={18} fill="#ffd27a" opacity={0.8} />)}
      <circle cx={930} cy={500} r={34} fill="#f3ecd2" opacity={0.85} />
    </g>
    {rain && <Rain t={t} x={720} y={420} w={270} h={560} n={26} />}
    <line x1={855} y1={420} x2={855} y2={980} stroke="#2b1d1d" strokeWidth={12} /><line x1={720} y1={700} x2={990} y2={700} stroke="#2b1d1d" strokeWidth={12} />
    <rect x={690} y={990} width={330} height={26} fill="#2b1d1d" stroke={INK} strokeWidth={6} />
    {/* abajur */}
    <circle cx={600} cy={830} r={240} fill="url(#lampGlow)" />
    <rect x={560} y={980} width={80} height={110} fill="#3b2a2e" stroke={INK} strokeWidth={6} />
    <line x1={600} y1={980} x2={600} y2={880} stroke={INK} strokeWidth={8} />
    <polygon points="555,880 645,880 625,800 575,800" fill="#f2c46a" stroke={INK} strokeWidth={6} />
    {/* cama */}
    <rect x={30} y={900} width={70} height={450} rx={10} fill="#5b3a3a" stroke={INK} strokeWidth={8} />
    <rect x={40} y={1120} width={500} height={120} rx={18} fill="#e9e0f0" stroke={INK} strokeWidth={8} />
    <rect x={40} y={1235} width={500} height={110} fill="#5b3a3a" stroke={INK} strokeWidth={8} />
    <ellipse cx={170} cy={1110} rx={80} ry={36} fill="#f4f0f8" stroke={INK} strokeWidth={7} />
    {/* paredes fechando */}
    {squeeze > 0 && (
      <g>
        <rect x={-560 + squeeze * 250} y={-100} width={560} height={2200} fill="#1e1f4d" stroke={INK} strokeWidth={10} />
        <rect x={1080 - squeeze * 250} y={-100} width={560} height={2200} fill="#1e1f4d" stroke={INK} strokeWidth={10} />
        <rect x={-100} y={-560 + squeeze * 180} width={1280} height={560} fill="#191a42" stroke={INK} strokeWidth={10} />
        <rect width={1080} height={1920} fill="url(#vignette)" opacity={squeeze * 0.8} />
      </g>
    )}
  </g>
);
const Blanket = () => (
  <path d="M40,1250 L40,1170 C170,1150 280,1100 370,1105 C460,1100 520,1140 540,1160 L540,1250 Z" fill="#7a4a7a" stroke={INK} strokeWidth={8} />
);

const TeoRoom: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect width={1080} height={1210} fill="#2c4b5c" />
    {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 130 + 60} y={0} width={4} height={1200} fill="#284454" />)}
    <rect y={1200} width={1080} height={720} fill="#3d2c2a" />
    {Array.from({ length: 8 }, (_, i) => <line key={i} x1={0} y1={1260 + i * 85} x2={1080} y2={1260 + i * 85} stroke="#2d201f" strokeWidth={5} />)}
    <rect y={1186} width={1080} height={26} fill="#1f1a1c" />
    {/* janela à esquerda */}
    <rect x={70} y={400} width={310} height={600} fill="#2b1d1d" stroke={INK} strokeWidth={8} />
    <rect x={90} y={420} width={270} height={560} fill="url(#night)" />
    <rect x={90} y={740} width={110} height={240} fill="#151a33" /><rect x={250} y={690} width={110} height={290} fill="#12162c" />
    <rect x={120} y={790} width={14} height={18} fill="#ffd27a" opacity={0.8} /><rect x={290} y={740} width={14} height={18} fill="#ffd27a" opacity={0.8} />
    <Rain t={t} x={90} y={420} w={270} h={560} n={26} />
    <line x1={225} y1={420} x2={225} y2={980} stroke="#2b1d1d" strokeWidth={12} /><line x1={90} y1={700} x2={360} y2={700} stroke="#2b1d1d" strokeWidth={12} />
    {/* pôster */}
    <Frame x={520} y={340} w={180} h={250}>
      <circle cx={610} cy={430} r={46} fill="#e0603e" stroke={INK} strokeWidth={4} />
      <rect x={545} y={500} width={130} height={60} fill="#2f8f8a" stroke={INK} strokeWidth={4} />
    </Frame>
    {/* escrivaninha */}
    <rect x={760} y={760} width={250} height={170} rx={10} fill="#20242e" stroke={INK} strokeWidth={8} />
    <rect x={776} y={776} width={218} height={138} fill="#5e8fd6" opacity={0.85} />
    <rect x={870} y={930} width={30} height={60} fill="#20242e" stroke={INK} strokeWidth={6} />
    <rect x={720} y={985} width={330} height={36} fill="#6b4a36" stroke={INK} strokeWidth={8} />
    <line x1={750} y1={1020} x2={750} y2={1200} stroke={INK} strokeWidth={12} /><line x1={1020} y1={1020} x2={1020} y2={1200} stroke={INK} strokeWidth={12} />
    <circle cx={880} cy={850} r={260} fill="url(#phoneGlow)" />
  </g>
);

// Dois prédios frente a frente, cada um com uma janela acesa.
const Street: React.FC<{ t: number; warm: number; rain: number; signA?: number; signB?: number; faceA: Face; faceB: Face }> = ({ t, warm, rain, signA = 0, signB = 0, faceA, faceB }) => {
  const winFill = (x: number) => (
    <g>
      <rect x={x} y={760} width={270} height={330} fill="url(#coolWin)" />
      <rect x={x} y={760} width={270} height={330} fill="url(#warmWin)" opacity={warm} />
    </g>
  );
  const sign = (txt: string[], p: number) =>
    p > 0 ? (
      <g transform={`translate(0,${(1 - p) * 60})`} opacity={p}>
        <rect x={-115} y={-245} width={230} height={135} rx={6} fill="#fbf7ea" stroke={INK} strokeWidth={7} />
        {txt.map((l, i) => (
          <text key={i} x={0} y={(txt.length > 1 ? -190 : -165) + i * 46} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill="#1c1420">{l}</text>
        ))}
      </g>
    ) : null;
  const handsUp: P = [-60, -190], handsUpR: P = [60, -190];
  return (
    <g>
      <rect width={1080} height={1920} fill="url(#night)" />
      <circle cx={540} cy={300} r={70} fill="#f3ecd2" opacity={0.9} />
      {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 211) % 1080} cy={(i * 97) % 600} r={2.5} fill="#fff" opacity={0.5 + (i % 3) * 0.15} />)}
      {/* prédio esquerdo */}
      <rect x={-20} y={480} width={480} height={1500} fill="#5b4a6e" stroke={INK} strokeWidth={10} />
      {/* prédio direito */}
      <rect x={620} y={440} width={480} height={1540} fill="#46566c" stroke={INK} strokeWidth={10} />
      {[[30, 560], [250, 560], [30, 1200], [250, 1200], [30, 1460], [250, 1460]].map(([a, b], i) => <rect key={"l" + i} x={a} y={b} width={170} height={190} fill="#262238" stroke={INK} strokeWidth={6} />)}
      {[[680, 520], [880, 520], [680, 1200], [880, 1200], [680, 1460], [880, 1460]].map(([a, b], i) => <rect key={"r" + i} x={a} y={b} width={170} height={190} fill="#22283a" stroke={INK} strokeWidth={6} />)}
      {/* janela da Lia */}
      <g>
        {winFill(120)}
        <clipPath id="cwA"><rect x={120} y={760} width={270} height={330} /></clipPath>
        <g clipPath="url(#cwA)">
          <Bean look={LIA} face={faceA} t={t} x={255} y={1130} sc={0.62} lookX={10}
            armL={signA > 0 ? handsUp : undefined} armR={signA > 0 ? handsUpR : undefined} prop={sign(["VOCÊ", "TAMBÉM?"], signA)} />
        </g>
        <rect x={120} y={760} width={270} height={330} fill="none" stroke={INK} strokeWidth={12} />
        <rect x={100} y={1086} width={310} height={24} fill="#2b2233" stroke={INK} strokeWidth={6} />
      </g>
      {/* janela do Téo */}
      <g>
        {winFill(690)}
        <clipPath id="cwB"><rect x={690} y={760} width={270} height={330} /></clipPath>
        <g clipPath="url(#cwB)">
          <Bean look={TEO} face={faceB} t={t} x={825} y={1130} sc={0.62} lookX={-10}
            armL={signB > 0 ? handsUp : undefined} armR={signB > 0 ? handsUpR : undefined} prop={sign(["TAMBÉM."], signB)} />
        </g>
        <rect x={690} y={760} width={270} height={330} fill="none" stroke={INK} strokeWidth={12} />
        <rect x={670} y={1086} width={310} height={24} fill="#252b3a" stroke={INK} strokeWidth={6} />
      </g>
      {/* poste */}
      <line x1={540} y1={1920} x2={540} y2={1250} stroke={INK} strokeWidth={14} />
      <circle cx={540} cy={1240} r={22} fill="#ffd98a" stroke={INK} strokeWidth={6} />
      <circle cx={540} cy={1240} r={160} fill="url(#lampGlow)" />
      {rain > 0 && <Rain t={t} x={0} y={0} w={1080} h={1920} n={90} op={0.45 * rain} />}
    </g>
  );
};

// ---------- cenas ----------
const SceneBed: React.FC<{ close?: boolean }> = ({ close }) => {
  const t = useCurrentFrame();
  const keys: K[] = close
    ? [{ t: 0, x: 380, y: 960, k: 2.4 }, { t: 3.5, x: 375, y: 950, k: 2.65 }]
    : [{ t: 0, x: 480, y: 1000, k: 1.2 }, { t: 4.5, x: 450, y: 1010, k: 1.32 }];
  return (
    <Cam keys={keys}>
      <Stage>
        <LiaRoom t={t} />
        <Bean look={LIA} face="sad" t={t} x={370} y={1250} sc={1.15} armL={close ? [-20, -190] : [-30, -150]} armR={close ? [20, -190] : [30, -150]}
          phone={close} lookX={close ? 0 : 6} />
        <Blanket />
      </Stage>
    </Cam>
  );
};

export const ScenePhone: React.FC<{ reply?: number }> = ({ reply = 2.5 }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = (at: number) => spring({ frame: t - s(at), fps, config: { damping: 14 } });
  const bubble = (at: number, y: number, txt: string, mine: boolean) => {
    const p = pop(at);
    if (p <= 0.001) return null;
    return (
      <g transform={`translate(${mine ? 690 : 390},${y}) scale(${p})`} opacity={p}>
        <rect x={mine ? -300 : -10} y={-42} width={310} height={84} rx={30} fill={mine ? "#3d7bf2" : "#e9e9ef"} />
        <text x={mine ? -145 : 145} y={14} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={36} fill={mine ? "#fff" : "#222"}>{txt}</text>
      </g>
    );
  };
  const typing = t > s(reply - 1.0) && t < s(reply - 0.1);
  return (
    <Cam keys={[{ t: 0, x: 540, y: 960, k: 1.0 }, { t: 4.5, x: 540, y: 960, k: 1.07 }]}>
      <Stage bg="#b8662f">
        <rect width={1080} height={1920} fill="#b8662f" />
        {Array.from({ length: 60 }, (_, i) => <circle key={i} cx={(i * 173) % 1080} cy={(i * 331) % 1920} r={5 + (i % 4) * 3} fill="#a85a28" />)}
        <rect x={240} y={420} width={600} height={1080} rx={70} fill="#111" stroke={INK} strokeWidth={10} />
        <rect x={270} y={460} width={540} height={1000} rx={46} fill="#1b1d26" />
        <circle cx={540} cy={560} r={44} fill="#e2b33c" stroke={INK} strokeWidth={5} />
        <text x={540} y={575} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill="#1b1d26">M</text>
        <text x={540} y={650} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={36} fill="#fff">Mari</text>
        <line x1={300} y1={690} x2={780} y2={690} stroke="#333849" strokeWidth={3} />
        {bubble(0.3, 790, "sumiu, hein?", false)}
        {bubble(0.8, 890, "tá tudo bem?", false)}
        {typing && (
          <g transform="translate(700,1000)">
            <rect x={-110} y={-36} width={120} height={72} rx={30} fill="#3d7bf2" opacity={0.6} />
            {[0, 1, 2].map((i) => <circle key={i} cx={-80 + i * 30} cy={0} r={9} fill="#fff" opacity={0.4 + 0.6 * ((Math.floor(t / 5) + i) % 3 === 0 ? 1 : 0)} />)}
          </g>
        )}
        {bubble(reply, 1000, "tô ótima :)", true)}
        <rect x={300} y={1380} width={480} height={56} rx={28} fill="#2a2d3a" />
      </Stage>
    </Cam>
  );
};

const SceneSqueeze: React.FC = () => {
  const t = useCurrentFrame();
  const sq = clamp01(t / s(5.2));
  return (
    <Cam keys={[{ t: 0, x: 540, y: 1000, k: 1.0 }, { t: 5.5, x: 540, y: 1060, k: 1.18 }]}>
      <Stage>
        <LiaRoom t={t} squeeze={ease(sq)} />
        <Bean look={LIA} face={t > s(2.5) ? "shock" : "worried"} t={t} x={540} y={1600} sc={1.6} lookX={Math.sin(t / 14) * 14} />
      </Stage>
    </Cam>
  );
};

const SceneWindow: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <Cam keys={[{ t: 0, x: 830, y: 860, k: 1.45 }, { t: 5, x: 830, y: 840, k: 1.58 }]}>
      <Stage>
        <LiaRoom t={t} />
        <Bean look={LIA} face="sad" t={t} x={800} y={1420} sc={1.45} lookX={14} armR={[96, -330]} />
      </Stage>
    </Cam>
  );
};

const SceneAcross: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <Cam keys={[{ t: 0, x: 825, y: 925, k: 1.6 }, { t: 5, x: 825, y: 930, k: 2.0 }]}>
      <Stage>
        <Street t={t} warm={0} rain={1} faceA="sad" faceB="sad" />
        {/* moldura da janela dela na frente da câmera */}
        <rect x={-200} y={-200} width={1480} height={2320} fill="none" stroke="#2b1d1d" strokeWidth={0} />
      </Stage>
    </Cam>
  );
};

const SceneTeo: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <Cam keys={[{ t: 0, x: 600, y: 1150, k: 1.7 }, { t: 5, x: 600, y: 1130, k: 1.95 }]}>
      <Stage>
        <TeoRoom t={t} />
        <Bean look={TEO} face="sad" t={t} x={600} y={1600} sc={1.6} phone armL={[-20, -190]} armR={[20, -190]} tear={t > s(2.6)} />
      </Stage>
    </Cam>
  );
};

const SceneSplit: React.FC = () => {
  const t = useCurrentFrame();
  const z = 1 + 0.05 * (t / s(6.5));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <div style={{ position: "absolute", top: 0, left: 0, width: 1080, height: 956, overflow: "hidden" }}>
        <div style={{ position: "absolute", width: 1080, height: 1920, transformOrigin: "380px 1000px", transform: `translateY(-400px) scale(${z})` }}>
          <Stage>
            <LiaRoom t={t} />
            <Bean look={LIA} face="sad" t={t} x={370} y={1250} sc={1.15} armL={[-30, -150]} armR={[30, -150]} />
            <Blanket />
          </Stage>
        </div>
      </div>
      <div style={{ position: "absolute", top: 964, left: 0, width: 1080, height: 956, overflow: "hidden" }}>
        <div style={{ position: "absolute", width: 1080, height: 1920, transformOrigin: "600px 1100px", transform: `translateY(-820px) scale(${z})` }}>
          <Stage>
            <TeoRoom t={t} />
            <Bean look={TEO} face="sad" t={t} x={600} y={1600} sc={1.6} />
          </Stage>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SceneSigns: React.FC = () => {
  const t = useCurrentFrame();
  const a = clamp01((t - s(1.2)) / 10);
  const b = clamp01((t - s(3.0)) / 10);
  return (
    <Cam keys={[{ t: 0, x: 540, y: 920, k: 1.25 }, { t: 5.5, x: 540, y: 925, k: 1.38 }]}>
      <Stage>
        <Street t={t} warm={0.15} rain={1} signA={a} signB={b} faceA={a > 0 ? "worried" : "sad"} faceB={b > 0 ? "smile" : t > s(2) ? "shock" : "sad"} />
      </Stage>
    </Cam>
  );
};

const SceneTogether: React.FC = () => {
  const t = useCurrentFrame();
  const warm = clamp01(t / s(2));
  const rain = 1 - clamp01((t - s(1)) / s(2.5));
  return (
    <Cam keys={[{ t: 0, x: 540, y: 925, k: 1.3 }, { t: 6, x: 540, y: 980, k: 1.0 }]}>
      <Stage>
        <Street t={t} warm={warm} rain={rain} faceA="smile" faceB="smile" />
      </Stage>
    </Cam>
  );
};

const SceneEnd: React.FC = () => {
  const t = useCurrentFrame();
  const fadeIn = clamp01(t / 12);
  return (
    <AbsoluteFill style={{ background: "#07060d" }}>
      <AbsoluteFill style={{ opacity: 0.2 * fadeIn, filter: "blur(4px)" }}>
        <Stage bg="transparent"><Street t={t} warm={1} rain={0} faceA="smile" faceB="smile" /></Stage>
      </AbsoluteFill>
      <AbsoluteFill><Stage bg="transparent"><Rain t={t} x={0} y={0} w={1080} h={1920} n={50} op={0.25} /></Stage></AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- texto na tela ----------
type TextData = { labels: [number, number, string][]; subs: [number, string][]; scenes: [number, number][]; card: [number, number]; total: number;
  /** top-left credit and the now-playing card [title, subtitle, icon]; null = no card */
  credit?: string; cardInfo?: [string, string, string] | null };
export const TextLayer: React.FC<{ data?: TextData }> = ({ data }) => {
  const { labels: LABELS, subs: SUBS, scenes: SCENES, card, total } = data ?? { labels: LABELS0, subs: SUBS0, scenes: SCENES0, card: [18.5, 22] as [number, number], total: 56 };
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = f / fps;
  const label = LABELS.find(([a, b]) => sec >= a && sec < b);
  let sub: string | null = null;
  let subStart = 0;
  for (let i = 0; i < SUBS.length; i++) {
    const [a, txt] = SUBS[i];
    const sceneEnd = SCENES.find(([x, y]) => a >= x && a < y)?.[1] ?? total;
    const next = i + 1 < SUBS.length ? Math.min(SUBS[i + 1][0], sceneEnd) : sceneEnd;
    if (sec >= a && sec < next) { sub = txt; subStart = a; }
  }
  const labelPop = label ? spring({ frame: f - Math.round(label[0] * fps), fps, config: { damping: 12, stiffness: 220 } }) : 0;
  const subPop = sub ? clamp01((f - Math.round(subStart * fps)) / 4) : 0;
  const credit = data?.credit ?? "LOVELY / BILLIE EILISH & KHALID";
  const info = data?.cardInfo === undefined ? (["Lovely", "Billie Eilish & Khalid", "♪"] as [string, string, string]) : data.cardInfo;
  const np = !info ? 0 : spring({ frame: f - s(card[0]), fps, config: { damping: 15 } }) - spring({ frame: f - s(card[1]), fps, config: { damping: 15 } });
  return (
    <AbsoluteFill style={{ fontFamily: FONT, pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 54, left: 44, color: "#fff", fontSize: 24, fontWeight: 800, letterSpacing: 1.5, opacity: 0.92,
        textShadow: "0 2px 4px rgba(0,0,0,.6)" }}>{credit}</div>
      {label && (
        <div style={{ position: "absolute", top: 250, width: "100%", display: "flex", justifyContent: "center" }}>
          <div style={{ background: "#0d0b10", color: "#ffd23f", fontSize: 46, fontWeight: 900, padding: "10px 22px", letterSpacing: 1,
            transform: `scale(${0.6 + 0.4 * labelPop})`, opacity: Math.min(1, labelPop * 1.5) }}>{label[2]}</div>
        </div>
      )}
      {info && np > 0.01 && (
        <div style={{ position: "absolute", top: 120 - (1 - np) * 260, width: "100%", display: "flex", justifyContent: "center" }}>
          <div style={{ width: 760, height: 150, background: "rgba(250,250,252,.96)", borderRadius: 30, display: "flex", alignItems: "center", gap: 26,
            padding: "0 26px", boxShadow: "0 8px 30px rgba(0,0,0,.35)" }}>
            <div style={{ width: 104, height: 104, borderRadius: 18, background: "linear-gradient(135deg,#3a3d8c,#2f8f8a)", display: "flex",
              alignItems: "center", justifyContent: "center", color: "#ffd23f", fontSize: 64, fontWeight: 900 }}>{info[2]}</div>
            <div>
              <div style={{ fontSize: 40, fontWeight: 900, color: "#111" }}>{info[0]}</div>
              <div style={{ fontSize: 30, fontWeight: 600, color: "#555" }}>{info[1]}</div>
            </div>
          </div>
        </div>
      )}
      {sub && (
        <div style={{ position: "absolute", top: 1430, width: "100%", display: "flex", justifyContent: "center", padding: "0 70px", boxSizing: "border-box" }}>
          <div style={{ color: "#fff", fontSize: 66, fontWeight: 800, textAlign: "center", lineHeight: 1.15, WebkitTextStroke: "10px #000",
            paintOrder: "stroke fill", opacity: subPop, transform: `translateY(${(1 - subPop) * 10}px)` }}>{sub}</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

const SCENE_COMPONENTS: React.FC[] = [
  () => <SceneBed />, () => <SceneBed close />, ScenePhone, SceneSqueeze, SceneWindow, SceneAcross, SceneTeo, SceneSplit, SceneSigns, SceneTogether, SceneEnd,
];

export const LovelyShort: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    {SCENES0.map(([a, b], i) => {
      const C = SCENE_COMPONENTS[i];
      return (
        <Sequence key={i} from={s(a)} durationInFrames={s(b) - s(a)}>
          <C />
        </Sequence>
      );
    })}
    <TextLayer />
  </AbsoluteFill>
);
