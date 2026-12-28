// Resident Evil 0 refeito com o elenco PS1 em Blender. A imagem vem pronta e muda de public/resident-evil-0-2/ps1_3d.mp4
// (blender/modelos/re0_ps1/re0_filme.py + filtro.py, 540x960, 24 qps); aqui entram
// linhas de TV, vinheta, legendas, etiquetas e banner.
// Texto, tempos e narração são os do vídeo no molde (residentevil0v2/ResidentEvil0v2.tsx).
import React from "react";
import { AbsoluteFill, Audio, getInputProps, OffthreadVideo, Sequence, staticFile } from "remotion";
import { Banner } from "../comum/Banner";
import { TextLayer } from "../comum/Legenda";
import { useTexto } from "../texto";

export const RE0_PS1_FPS = 24, RE0_PS1_FRAMES = 2557;
const TOTAL = RE0_PS1_FRAMES / RE0_PS1_FPS, BANNER_S = 4;
const q = (s: number) => Math.round(s * RE0_PS1_FPS);

export const ResidentEvil0Ps1: React.FC = () => {
  const tx = useTexto("resident-evil-0-2");
  const sem = (getInputProps() as { semTexto?: boolean }).semTexto;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <OffthreadVideo src={staticFile("resident-evil-0-2/ps1_3d.mp4")} muted style={{ width: "100%", height: "100%" }} />
      <AbsoluteFill style={{ background: "repeating-linear-gradient(180deg, transparent 0 2px, rgba(0,0,0,.18) 2px 3px)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 75% at 50% 50%, transparent 45%, rgba(0,0,0,.42) 100%)" }} />
      {!sem && (
        <>
          <TextLayer data={{ ...tx, total: TOTAL, card: [0, 0], credit: "CAPCOM / RESIDENT EVIL 0", cardInfo: null, scenes: [[0, TOTAL]] }} />
          <Sequence from={q(91.8)} durationInFrames={q(BANNER_S)}>
            <Banner tipo="games" titulo="Resident Evil 0" subtitulo="Capcom" detalhe="GameCube · 2002" imagem="resident-evil-0-2/jogo.jpg" capitulo={0} progresso={0.1} duracao={q(BANNER_S)} />
          </Sequence>
        </>
      )}
    </AbsoluteFill>
  );
};
/** só a narração (games não leva música) */
export const ResidentEvil0Ps1Audio: React.FC<{ musica: boolean }> = () => <AbsoluteFill><Audio src={staticFile("resident-evil-0-2/narracao.mp3")} /></AbsoluteFill>;
