// "AiAiA" (Ado) refeito com o elenco PS1 em Blender. A imagem vem pronta e muda de public/aiaia/ps1.mp4
// (blender/videos/aiaia/cenas.py + videos/aiaia/ps1.py, 24 qps); aqui entram só legendas, cartões e banner.
// Texto, tempos e áudio são os do vídeo de 25/12/2026 (versão 2D, apagada em 28/12/2026).
import React from "react";
import { AbsoluteFill, getInputProps, OffthreadVideo, Sequence, staticFile } from "remotion";
import { Banner } from "../comum/Banner";
import { CartaoMusica, CartaoPergunta } from "../comum/Cartoes";
import { TextLayer } from "../comum/Legenda";
import { Som } from "../comum/Som";
import { useTexto } from "../texto";

export const AIAIA_PS1_FPS = 24, AIAIA_PS1_FRAMES = 2452;
const COR = "#e86a9a", TOTAL = AIAIA_PS1_FRAMES / AIAIA_PS1_FPS;
const q = (s: number) => Math.round(s * AIAIA_PS1_FPS);

export const AiaiaPs1: React.FC = () => {
  const tx = useTexto("aiaia");
  // sem as etiquetas que cobririam o nome no celular (joinha) e a que ficaria atrás do banner
  const labels = tx.labels.filter(([, , t]) => t !== "👍" && t !== "AIAIA.");
  const sem = (getInputProps() as { semTexto?: boolean }).semTexto;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <OffthreadVideo src={staticFile("aiaia/ps1.mp4")} muted style={{ width: "100%", height: "100%" }} />
      {!sem && (
        <>
          <TextLayer data={{ ...tx, labels, total: TOTAL, card: [0, 0], credit: "ADO / AIAIA", cardInfo: null, scenes: [[0, TOTAL]] }} />
          <CartaoMusica de={0} ate={q(2.4)} titulo="AIAIA" artista="Ado" cor={COR} />
          <CartaoPergunta de={AIAIA_PS1_FRAMES - q(3.6)} ate={AIAIA_PS1_FRAMES + 1} pergunta="ELE DEVIA TER FALADO ANTES?" cor={COR} />
          <Sequence from={q(49.4)} durationInFrames={q(4)}>
            <Banner titulo="AiAiA" subtitulo="Ado" detalhe="single (2026)" imagem="aiaia/ps1_banner.png" cor={COR} duracao={q(4)} />
          </Sequence>
        </>
      )}
    </AbsoluteFill>
  );
};

export const AiaiaPs1Audio: React.FC<{ musica: boolean }> = ({ musica }) => (
  <Som pasta="aiaia" fim={90.12} split={52.3} pausa={7.5} musica={musica} musicStart={36.7} volume={{ voz: 0.16, refrao: 0.95, fim: 0.95 }} />
);
