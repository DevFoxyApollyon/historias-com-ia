// Som de um vídeo 3D: narração (pode parar no refrão e voltar `pausa` segundos depois) + música por baixo, que sobe no buraco e no fim.
// Tempos em segundos da narração. Arquivos em public/<pasta>/ (narracao.mp3 e musica.mp3). Games: musica={false} (só a narração).
import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useVideoConfig } from "remotion";
export type SomProps = { pasta: string; fim: number; split?: number; pausa?: number; musica?: boolean; musicStart?: number; musicFile?: string;
  volume?: { voz?: number; refrao?: number; fim?: number } };
export const Som: React.FC<SomProps> = ({ pasta, fim, split, pausa = 0, musica = true, musicStart = 0, musicFile = "musica.mp3", volume }) => {
  const { fps, durationInFrames: end } = useVideoConfig(), F = (s: number) => Math.round(s * fps);
  const v = { voz: 0.16, refrao: 0.6, fim: 0.45, ...volume }, voz = staticFile(`${pasta}/narracao.mp3`), m = fps * 0.4;
  const last = fim - 0.6 + (split === undefined ? 0 : pausa);
  const x = [0, fps / 2], y = [0, v.voz];
  if (split !== undefined) { x.push(F(split - 0.5), F(split + 0.3), F(split + pausa - 0.5), F(split + pausa + 0.3)); y.push(v.voz, v.refrao, v.refrao, v.voz); }
  x.push(F(last), F(last + 0.6), end - m, end); y.push(v.voz, v.fim, v.fim, 0);
  return (
    <AbsoluteFill>
      {split === undefined ? <Audio src={voz} /> : (
        <>
          <Sequence durationInFrames={F(split)}><Audio src={voz} /></Sequence>
          <Sequence from={F(split + pausa)}><Audio src={voz} startFrom={F(split)} /></Sequence>
        </>
      )}
      {musica && <Audio src={staticFile(`${pasta}/${musicFile}`)} startFrom={F(musicStart)} volume={(f) => interpolate(f, x, y, { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />}
    </AbsoluteFill>
  );
};
