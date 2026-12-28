import React from "react";
import { Composition, Still } from "remotion";
import { Capa, capaPadrao } from "./videos/capa/Capa";
import { CapaGame, capaGamePadrao } from "./videos/capa/CapaGame";
import { CapaShort, capaShortPadrao } from "./videos/capa/CapaShort";
import { BannerDemo } from "./videos/comum/Banner";
import { ResidentEvil0Ps1, ResidentEvil0Ps1Audio, RE0_PS1_FPS, RE0_PS1_FRAMES } from "./videos/re0ps1/ResidentEvil0Ps1";
import { AiaiaPs1, AiaiaPs1Audio, AIAIA_PS1_FPS, AIAIA_PS1_FRAMES } from "./videos/aiaia/AiaiaPs1";
// A animação é feita no Blender (blender/). Aqui entram só legenda, cartões, banner, capa e som.
// Vídeo novo: copie videos/aiaia/ (música) ou videos/re0ps1/ (games e terror) para videos/<nome>/ e registre o par <Nome> + <Nome>Audio.
export const Root: React.FC = () => (
  <>
    <Composition id="ResidentEvil0Ps1" component={ResidentEvil0Ps1} durationInFrames={RE0_PS1_FRAMES} fps={RE0_PS1_FPS} width={1080} height={1920} />
    <Composition id="ResidentEvil0Ps1Audio" component={ResidentEvil0Ps1Audio} durationInFrames={RE0_PS1_FRAMES} fps={RE0_PS1_FPS} width={1080} height={1920} defaultProps={{ musica: false }} />
    <Composition id="AiaiaPs1" component={AiaiaPs1} durationInFrames={AIAIA_PS1_FRAMES} fps={AIAIA_PS1_FPS} width={1080} height={1920} />
    <Composition id="AiaiaPs1Audio" component={AiaiaPs1Audio} durationInFrames={AIAIA_PS1_FRAMES} fps={AIAIA_PS1_FPS} width={1080} height={1920} defaultProps={{ musica: true }} />
    <Composition id="BannerDemo" component={BannerDemo} durationInFrames={120} fps={30} width={1080} height={1920} />
    <Still id="Capa" component={Capa} width={1080} height={1920} defaultProps={capaPadrao} />
    <Still id="CapaGame" component={CapaGame} width={1080} height={1920} defaultProps={capaGamePadrao} />
    <Still id="CapaShort" component={CapaShort} width={1080} height={1920} defaultProps={capaShortPadrao} />
  </>
);
