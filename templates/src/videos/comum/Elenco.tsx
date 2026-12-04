import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Pen, bodyFront, GAROTO, GAROTA, Outfit, FrontOpts, Expr, Maos, Sinal } from "./toon";
import { EXTRAS, roupaDeClima } from "./musica";
import { ARQUETIPOS } from "./games";
import { celular, chat, bloqueio, mapa, passagem, tocando, ingresso } from "./telas";
import { PALETAS } from "./clima";

// Folha de conferência do kit (composição "Elenco", 4 quadros; 2 = poses, 3 = personagens novos + Pipo):
//   quadro 0 = HISTÓRIAS DE MÚSICA (casal fixo, expressões, mãos, sinais, clima, extras)
//   quadro 1 = HISTÓRIAS DE GAMES (arquétipos com roupa de jogo) + telas + paletas
// Render: npx remotion still src/index.ts Elenco ../out/elenco_musica.png --frame=0  (e --frame=1 para games)

const Boneco: React.FC<{ o: Outfit; f: FrontOpts; w?: number; dx?: number; rotulo?: string }> = ({ o, f, w = 130, dx = 0, rotulo }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!, k = (2 * w) / 600, g = c.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, 0, 0);
    bodyFront(new Pen(g), o, { mode: "stand", ...f });
  }, [o, f, w]);
  return (
    <div style={{ marginLeft: dx, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <canvas ref={ref} width={2 * w} height={(2 * w * 1000) / 600} style={{ width: w, height: (w * 1000) / 600 }} />
      {rotulo && <div style={{ color: "#cfd3ea", font: "600 15px Inter, 'Segoe UI', Arial", marginTop: -6 }}>{rotulo}</div>}
    </div>
  );
};

const Tela: React.FC<{ draw: (g: CanvasRenderingContext2D) => void; w: number; h: number; dw: number }> = ({ draw, w, h, dw }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const g = ref.current!.getContext("2d")!; g.clearRect(0, 0, w, h); draw(g); }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={{ width: dw, height: (dw * h) / w }} />;
};

const T: React.FC<{ children: React.ReactNode; big?: boolean }> = ({ children, big }) => (
  <div style={{ color: big ? "#ffffff" : "#ffd84a", fontSize: big ? 40 : 24, fontWeight: 800, margin: big ? "22px 0 0 24px" : "12px 0 2px 24px", fontFamily: "Inter, 'Segoe UI', Arial" }}>{children}</div>
);
const Row: React.FC<{ children: React.ReactNode }> = ({ children }) => <div style={{ display: "flex", alignItems: "flex-end", paddingLeft: 16, flexWrap: "nowrap" }}>{children}</div>;

const EXPR_ELE: Expr[] = ["neutral", "smile_closed", "blush", "shy", "surprised", "annoyed", "sad", "determined"];
const EXPR_ELA: Expr[] = ["smile", "love", "cry", "worried", "shock", "laugh", "sleepy", "smile_closed"];
const MAOS: Maos[] = ["bolso", "cruzados", "orelha", "rosto", "boca", "acenar", "nuca", "peito"];
const SINAIS: Sinal[] = ["coracao", "exclamacao", "pergunta", "reticencias", "nuvem", "nota", "zzz", "brilho"];

const Musica: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg,#1b2040,#2a1f3a)" }}>
    <T big>Histórias de música · estilo próprio</T>
    <T>Garoto: moletom preto + fone azul (cabelo em tufos)</T>
    <Row>{EXPR_ELE.map((e) => <Boneco key={e} o={GAROTO} f={{ expr: e, idle: 0.4 }} w={128} rotulo={e} />)}</Row>
    <T>Garota: cabelo preto meio grande</T>
    <Row>{EXPR_ELA.map((e) => <Boneco key={e} o={GAROTA} f={{ expr: e, idle: 1.3 }} w={128} rotulo={e} />)}</Row>
    <T>Mãos (maos) e sinais (sinal)</T>
    <Row>{MAOS.map((m, i) => <Boneco key={m} o={i % 2 ? GAROTA : GAROTO} f={{ expr: m === "boca" ? "laugh" : m === "rosto" ? "surprised" : "smile_closed", maos: m, sinal: SINAIS[i], idle: i }} w={128} rotulo={m + " · " + SINAIS[i]} />)}</Row>
    <T>Clima, fala, pulo, encolher, vento, jeito</T>
    <Row>
      <Boneco o={roupaDeClima(GAROTO, "frio")} f={{ expr: "blush", maos: "boca" }} w={128} rotulo="frio (xadrez)" />
      <Boneco o={roupaDeClima(GAROTA, "neve")} f={{ expr: "smile_closed", neve: true }} w={128} rotulo="neve" />
      <Boneco o={roupaDeClima(GAROTO, "chuva")} f={{ expr: "sad", molhado: true, guardaChuva: "#d65a7a" }} w={128} rotulo="chuva" />
      <Boneco o={GAROTA} f={{ expr: "smile", vento: 0.9 }} w={128} rotulo="vento" />
      <Boneco o={GAROTO} f={{ expr: "smile", fala: 0.9 }} w={128} rotulo="fala" />
      <Boneco o={GAROTA} f={{ expr: "laugh", pulo: 0.6, maos: "acenar" }} w={128} rotulo="pulo" />
      <Boneco o={GAROTO} f={{ expr: "shy", encolher: 1, maos: "bolso" }} w={128} rotulo="encolher" />
      <Boneco o={GAROTA} f={{ mode: "stroll", phase: 0.2, jeito: "saltitante", expr: "smile_closed" }} w={128} rotulo="saltitante" />
    </Row>
    <T>Extras (roupa escolhida, nunca igual ao casal)</T>
    <Row>{Object.entries(EXTRAS).map(([n, o], i) => <Boneco key={n} o={o} f={{ expr: i % 2 ? "smile" : "smile_closed", idle: i }} w={i === 5 ? 110 : 140} rotulo={n} />)}</Row>
  </AbsoluteFill>
);

const Games: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg,#14261e,#1f1a30)" }}>
    <T big>Histórias de games · roupa do jogo no nosso estilo</T>
    <T>Arquétipos (troque as cores pelas do personagem; sem logo)</T>
    <Row>{Object.entries(ARQUETIPOS).map(([n, o], i) => <Boneco key={n} o={o} f={{ expr: i % 3 === 0 ? "determined" : i % 3 === 1 ? "neutral" : "smile", maos: i === 1 ? "cruzados" : undefined, idle: i }} w={148} rotulo={n} />)}</Row>
    <T>Close em HD (hd + canvas 2x)</T>
    <Row>
      <Boneco o={ARQUETIPOS.soldado} f={{ expr: "determined", hd: true }} w={260} />
      <Boneco o={GAROTO} f={{ expr: "blush", hd: true, maos: "orelha" }} w={260} />
      <Boneco o={GAROTA} f={{ expr: "love", hd: true, sinal: "coracao" }} w={260} />
    </Row>
    <T>Telas e objetos</T>
    <Row>
      <Tela w={360} h={720} dw={150} draw={(g) => celular(g, chat({ nome: "Isa", status: "visto por último às 22:58", msgs: [{ de: "outro", txt: "a estreia é amanhã", hora: "21:05" }, { de: "eu", txt: "vou ver aqui...", hora: "22:40" }, { de: "outro", txt: "tudo bem.", hora: "22:58" }] }))} />
      <div style={{ width: 8 }} />
      <Tela w={360} h={720} dw={150} draw={(g) => celular(g, bloqueio({ hora: "23:47", data: "terça-feira, 9 de dezembro", notifs: [{ titulo: "Chamada perdida (2)", sub: "Isa" }] }))} />
      <div style={{ width: 8 }} />
      <Tela w={360} h={720} dw={150} draw={(g) => celular(g, mapa({ rotulo: "Localização", hora: "02:00" }), false)} />
      <div style={{ width: 8 }} />
      <Tela w={360} h={720} dw={150} draw={(g) => celular(g, passagem({ de: "GRU", para: "HND", preco: "R$ 4.030", aviso: true }))} />
      <div style={{ width: 8 }} />
      <Tela w={360} h={720} dw={150} draw={(g) => celular(g, tocando({ titulo: "Nome da faixa", artista: "Artista", progresso: 0.4 }))} />
      <div style={{ width: 8 }} />
      <Tela w={512} h={256} dw={250} draw={(g) => ingresso({ codigo: "C14", titulo: "TEATRO · 2ª SESSÃO", linhas: ["AMANHÃ · 19:00"], destaque: "FILA C · CADEIRA 14" })(g)} />
    </Row>
    <T>Paletas (uma por cena)</T>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, padding: "0 24px" }}>
      {Object.entries(PALETAS).map(([n, p]) => (
        <div key={n} style={{ width: 106, fontFamily: "Inter, 'Segoe UI', Arial", color: "#ddd", fontSize: 14 }}>
          <div style={{ height: 60, borderRadius: 10, background: `linear-gradient(180deg,${p.ceu[0]},${p.ceu[1]})`, position: "relative" }}>
            <div style={{ position: "absolute", left: 8, bottom: 8, width: 20, height: 20, borderRadius: 10, background: p.luz }} />
            <div style={{ position: "absolute", left: 34, bottom: 8, width: 20, height: 20, borderRadius: 10, background: p.destaque }} />
          </div>
          {n}
        </div>
      ))}
    </div>
  </AbsoluteFill>
);

const NOVAS: Expr[] = ["linha", "olhaLado", "olhosGrandes", "apaixonado", "estrelas", "emburrado", "choro", "piscadinha", "pensativo", "envergonhado", "assustado", "feliz", "gatinho", "tedio", "olhaBaixo", "smile_closed"];
const Poses: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg,#2a1f3a,#1b2a40)" }}>
    <T big>Expressões novas e corpo inteiro</T>
    <T>Expressões (estilo próprio)</T>
    <Row>{NOVAS.slice(0, 8).map((e, i) => <Boneco key={e} o={i % 2 ? GAROTA : GAROTO} f={{ expr: e, idle: i, look: 1 }} w={128} rotulo={e} />)}</Row>
    <Row>{NOVAS.slice(8).map((e, i) => <Boneco key={e} o={i % 2 ? GAROTO : GAROTA} f={{ expr: e, idle: i, look: -1 }} w={128} rotulo={e} />)}</Row>
    <T>Andar natural (anda): 4 momentos do passo, sem pulinho</T>
    <Row>{[0, 0.25, 0.5, 0.75].map((ph, i) => <Boneco key={ph} o={i < 2 ? GAROTO : GAROTA} f={{ mode: "anda", phase: ph, expr: "smile_closed" }} w={128} rotulo={"fase " + ph} />)}
      <Boneco o={GAROTO} f={{ mode: "anda", phase: 0.3, jeito: "largado", expr: "olhaBaixo" }} w={128} rotulo="largado" />
      <Boneco o={GAROTA} f={{ mode: "anda", phase: 0.3, jeito: "saltitante", expr: "feliz" }} w={128} rotulo="saltitante" /></Row>
    <T>Sentar, chão, agachar, ajoelhar</T>
    <Row>
      <Boneco o={GAROTO} f={{ mode: "senta", expr: "linha" }} w={150} rotulo="senta" />
      <Boneco o={GAROTA} f={{ mode: "senta", expr: "feliz", maos: "paz" }} w={150} rotulo="senta + paz" />
      <Boneco o={GAROTO} f={{ mode: "chao", expr: "pensativo" }} w={150} rotulo="chao" />
      <Boneco o={GAROTA} f={{ mode: "agacha", expr: "olhosGrandes" }} w={150} rotulo="agacha" />
      <Boneco o={GAROTO} f={{ mode: "ajoelha", expr: "choro" }} w={150} rotulo="ajoelha" />
      <Boneco o={GAROTA} f={{ mode: "chao", expr: "gatinho", mascote: "pe" }} w={150} rotulo="chao + Pipo" />
    </Row>
    <T>Mãos novas e mascote Pipo</T>
    <Row>
      <Boneco o={GAROTO} f={{ expr: "piscadinha", maos: "paz", mascote: "cabeca" }} w={150} rotulo="paz + Pipo" />
      <Boneco o={GAROTA} f={{ expr: "estrelas", maos: "pazDupla" }} w={150} rotulo="pazDupla" />
      <Boneco o={GAROTO} f={{ expr: "feliz", maos: "camera" }} w={150} rotulo="camera" />
      <Boneco o={GAROTA} f={{ expr: "linha", maos: "segurar", mascote: "ombro" }} w={150} rotulo="segurar + Pipo" />
      <Boneco o={GAROTO} f={{ expr: "smile", fala: 0.7, blink: 1 }} w={150} rotulo="piscando" />
    </Row>
  </AbsoluteFill>
);

const Novos: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg,#1f2a3a,#2a1f34)" }}>
    <T big>Personagens novos (refs) e Pipo</T>
    <T>Música: extras novos</T>
    <Row>
      <Boneco o={EXTRAS.moletomVerde} f={{ expr: "linha", maos: "bolso", idle: 1 }} w={170} rotulo="moletomVerde" />
      <Boneco o={EXTRAS.casacoVermelho} f={{ expr: "feliz", idle: 2 }} w={170} rotulo="casacoVermelho" />
      <Boneco o={EXTRAS.colegial} f={{ expr: "assustado", maos: "segurar", idle: 3 }} w={170} rotulo="colegial" />
      <Boneco o={EXTRAS.colegial} f={{ mode: "anda", phase: 0.3, expr: "smile_closed", vento: 0.6 }} w={170} rotulo="anda + vento" />
    </Row>
    <T>Games: capuz, bruxa, cavaleira, maga</T>
    <Row>
      <Boneco o={ARQUETIPOS.encapuzado} f={{ expr: "determined", idle: 1 }} w={170} rotulo="encapuzado" />
      <Boneco o={ARQUETIPOS.bruxa} f={{ expr: "feliz", maos: "rosto", idle: 2 }} w={170} rotulo="bruxa" />
      <Boneco o={ARQUETIPOS.cavaleira} f={{ expr: "linha", idle: 3, vento: -0.5 }} w={170} rotulo="cavaleira" />
      <Boneco o={ARQUETIPOS.maga} f={{ expr: "piscadinha", maos: "segurar", idle: 4 }} w={170} rotulo="maga" />
    </Row>
    <T>Pipo reagindo junto (pipo: ...)</T>
    <Row>{(["normal", "pula", "esconde", "dorme", "susto", "feliz"] as const).map((r, i) => (
      <Boneco key={r} o={i % 2 ? GAROTA : GAROTO} f={{ expr: r === "susto" ? "assustado" : r === "dorme" ? "linha" : r === "esconde" ? "choro" : "feliz", mascote: "cabeca", pipo: r, idle: 0.6 + i }} w={150} rotulo={r} />
    ))}</Row>
  </AbsoluteFill>
);

const NAT = (o: Outfit): Outfit => ({ ...o, build: "natural" });
const Natural: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg,#26303f,#2a2234)" }}>
    <T big>Proporção: fofo (redondo) x natural</T>
    <Row>
      <Boneco o={GAROTO} f={{ expr: "smile_closed", idle: 1 }} w={200} rotulo="fofo" />
      <Boneco o={GAROTA} f={{ expr: "feliz", idle: 2 }} w={200} rotulo="fofo" />
      <Boneco o={NAT(GAROTO)} f={{ expr: "neutral", idle: 1 }} w={300} rotulo="natural" />
      <Boneco o={NAT(GAROTA)} f={{ expr: "smile", idle: 2, look: -0.5 }} w={300} rotulo="natural" />
    </Row>
    <T>Natural: andar e mãos</T>
    <Row>
      <Boneco o={NAT(GAROTO)} f={{ mode: "anda", phase: 0.2, expr: "linha", maos: "bolso" }} w={230} rotulo="anda" />
      <Boneco o={NAT(GAROTA)} f={{ mode: "anda", phase: 0.7, expr: "smile_closed", vento: 0.5 }} w={230} rotulo="anda + vento" />
      <Boneco o={NAT(GAROTO)} f={{ expr: "pensativo", maos: "cruzados" }} w={230} rotulo="cruzados" />
      <Boneco o={NAT(GAROTA)} f={{ expr: "envergonhado", maos: "segurar" }} w={230} rotulo="segurar" />
    </Row>
    <Row>
      <Boneco o={NAT(EXTRAS.colegial)} f={{ expr: "assustado" }} w={230} rotulo="colegial" />
      <Boneco o={NAT(ARQUETIPOS.encapuzado)} f={{ expr: "determined" }} w={230} rotulo="encapuzado" />
      <Boneco o={NAT(ARQUETIPOS.sobreviventeGarota)} f={{ expr: "linha" }} w={230} rotulo="sobrevivente" />
      <Boneco o={NAT(EXTRAS.casacoVermelho)} f={{ expr: "piscadinha" }} w={230} rotulo="casaco" />
    </Row>
  </AbsoluteFill>
);

export const Elenco: React.FC = () => { const f = useCurrentFrame(); return f === 0 ? <Musica /> : f === 1 ? <Games /> : f === 2 ? <Poses /> : f === 3 ? <Novos /> : <Natural />; };
