import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { Pen, bodyFront, GAROTO, GAROTA, Outfit, FrontOpts, Expr } from "./toon";
import { celular, chat, bloqueio, mapa, passagem, tocando, ingresso } from "./telas";
import { PALETAS } from "./clima";

// Folha de conferência do kit compartilhado (composição "Elenco"): expressões, poses do casal, telas e paletas.
// Render: npx remotion still src/index.ts Elenco ../out/elenco.png

const Boneco: React.FC<{ o: Outfit; f: FrontOpts; w?: number; dx?: number }> = ({ o, f, w = 130, dx = 0 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!, k = w / 600, g = c.getContext("2d")!;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, 600, 1000);
    bodyFront(new Pen(g), o, { mode: "stand", seed: 3, ...f });
  }, [o, f, w]);
  return <canvas ref={ref} width={w} height={(w * 1000) / 600} style={{ marginLeft: dx }} />;
};

const Tela: React.FC<{ draw: (g: CanvasRenderingContext2D) => void; w: number; h: number; dw: number }> = ({ draw, w, h, dw }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const g = ref.current!.getContext("2d")!; g.clearRect(0, 0, w, h); draw(g); }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={{ width: dw, height: (dw * h) / w }} />;
};

const T: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ color: "#ffd84a", fontSize: 26, fontWeight: 800, margin: "18px 0 4px 24px", fontFamily: "Inter, 'Segoe UI', Arial" }}>{children}</div>
);
const Row: React.FC<{ children: React.ReactNode }> = ({ children }) => <div style={{ display: "flex", alignItems: "flex-end", paddingLeft: 16 }}>{children}</div>;

const EXPR_ELE: Expr[] = ["neutral", "smile_closed", "blush", "shy", "sweat", "surprised", "annoyed", "determined"];
const EXPR_ELA: Expr[] = ["smile", "love", "cry", "sad", "worried", "shock", "laugh", "sleepy"];

export const Elenco: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg,#1b2040,#2a1f3a)" }}>
    <T>Garoto: moletom preto + fone azul</T>
    <Row>{EXPR_ELE.map((e) => <Boneco key={e} o={GAROTO} f={{ expr: e }} />)}</Row>
    <T>Garota: cabelo preto meio grande</T>
    <Row>{EXPR_ELA.map((e) => <Boneco key={e} o={GAROTA} f={{ expr: e }} />)}</Row>
    <T>Poses: mão dada · abraço · entregar · costas</T>
    <Row>
      <Boneco o={GAROTO} f={{ expr: "blush", reach: 1 }} w={190} />
      <Boneco o={GAROTA} f={{ expr: "smile_closed", reach: -1 }} w={190} dx={-82} />
      <Boneco o={GAROTO} f={{ expr: "smile_closed", hug: 1 }} w={190} dx={10} />
      <Boneco o={GAROTA} f={{ expr: "love" }} w={190} dx={-110} />
      <Boneco o={GAROTA} f={{ expr: "smile", give: 1 }} w={190} dx={10} />
      <Boneco o={GAROTO} f={{ expr: "surprised" }} w={190} dx={-70} />
      <Boneco o={GAROTO} f={{ back: true }} w={150} dx={0} />
    </Row>
    <T>Telas e objetos</T>
    <Row>
      <Tela w={360} h={720} dw={170} draw={(g) => celular(g, chat({ nome: "Isa", status: "visto por último às 22:58", msgs: [{ de: "outro", txt: "a estreia é amanhã", hora: "21:05" }, { de: "outro", txt: "vc vem?", hora: "21:06" }, { de: "eu", txt: "vou ver aqui...", hora: "22:40" }, { de: "outro", txt: "tudo bem.", hora: "22:58" }] }))} />
      <div style={{ width: 10 }} />
      <Tela w={360} h={720} dw={170} draw={(g) => celular(g, bloqueio({ hora: "23:47", data: "terça-feira, 9 de dezembro", notifs: [{ titulo: "Chamada perdida (2)", sub: "Isa" }] }))} />
      <div style={{ width: 10 }} />
      <Tela w={360} h={720} dw={170} draw={(g) => celular(g, mapa({ rotulo: "Localização", hora: "02:00" }), false)} />
      <div style={{ width: 10 }} />
      <Tela w={360} h={720} dw={170} draw={(g) => celular(g, passagem({ de: "GRU", para: "HND", preco: "R$ 4.030", aviso: true }))} />
      <div style={{ width: 10 }} />
      <Tela w={360} h={720} dw={170} draw={(g) => celular(g, tocando({ titulo: "Nome da faixa", artista: "Artista", progresso: 0.4 }))} />
    </Row>
    <Row><Tela w={512} h={256} dw={360} draw={(g) => ingresso({ codigo: "C14", titulo: "TEATRO · 2ª SESSÃO", linhas: ["AMANHÃ · 19:00"], destaque: "FILA C · CADEIRA 14" })(g)} /></Row>
    <T>Paletas (uma por cena)</T>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, padding: "0 24px" }}>
      {Object.entries(PALETAS).map(([n, p]) => (
        <div key={n} style={{ width: 106, fontFamily: "Inter, 'Segoe UI', Arial", color: "#ddd", fontSize: 14 }}>
          <div style={{ height: 70, borderRadius: 10, background: `linear-gradient(180deg,${p.ceu[0]},${p.ceu[1]})`, position: "relative" }}>
            <div style={{ position: "absolute", left: 8, bottom: 8, width: 22, height: 22, borderRadius: 11, background: p.luz }} />
            <div style={{ position: "absolute", left: 36, bottom: 8, width: 22, height: 22, borderRadius: 11, background: p.destaque }} />
          </div>
          {n}
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
