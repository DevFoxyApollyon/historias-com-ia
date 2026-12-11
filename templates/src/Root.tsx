import React from "react";
import { Composition, Still } from "remotion";
import { Capa, capaPadrao } from "./videos/capa/Capa";
import { CapaGame, capaGamePadrao } from "./videos/capa/CapaGame";
import { CapaShort, capaShortPadrao } from "./videos/capa/CapaShort";
import { BannerDemo } from "./videos/comum/Banner";
import { Elenco } from "./videos/comum/Elenco";
import { Folha, tamanhoFolha } from "./videos/comum/Folha";
import { Cenarios, NOMES } from "./videos/comum/Cenarios";
import { EfeitosDemo } from "./videos/comum/Efeitos";
import { EstiloNandupal, NANDU_FRAMES, ChoroAnime, CHORO_FRAMES, OuvindoMusica, OUVINDO_FRAMES } from "./videos/nandu/EstiloNandupal";
import { TesteSombrio, SOMBRIO_FRAMES } from "./videos/nandu/TesteSombrio";
import { Vivo, VIVO_QUADROS } from "./videos/comum/Vivo";
import { PisaShort, PISA_FRAMES } from "./videos/pisa/Pisa";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { RE1, RE1Audio, RE1_FRAMES } from "./videos/re1/RE1";
import { RE0, RE0Audio, RE0_FRAMES } from "./videos/re0/RE0";
import { RE2, RE2Audio, RE2_FRAMES } from "./videos/re2/RE2";
import { RE3, RE3Audio, RE3_FRAMES } from "./videos/re3/RE3";
import { RECV, RECVAudio, RECV_FRAMES } from "./videos/recv/RECV";
import { RE4, RE4Audio, RE4_FRAMES } from "./videos/re4/RE4";
import { RE5, RE5Audio, RE5_FRAMES } from "./videos/re5/RE5";
import { RE6, RE6Audio, RE6_FRAMES } from "./videos/re6/RE6";
import { RE7, RE7Audio, RE7_FRAMES } from "./videos/re7/RE7";
import { RE8, RE8Audio, RE8_FRAMES } from "./videos/re8/RE8";
import { RE9, RE9Audio, RE9_FRAMES } from "./videos/re9/RE9";
import { RE8SR, RE8SRAudio, RE8SR_FRAMES } from "./videos/re8sr/RE8SR";
import { SH0, SH0Audio, SH0_FRAMES } from "./videos/sh0/SH0";
import { TLOU, TLOUAudio, TLOU_FRAMES } from "./videos/tlou/TLOU";
import { TLOU2, TLOU2Audio, TLOU2_FRAMES } from "./videos/tlou2/TLOU2";
import { TLOULB, TLOULBAudio, TLOULB_FRAMES } from "./videos/tlouLB/TLOULB";
import { REDA, REDAAudio, REDA_FRAMES } from "./videos/redeadaim/REDA";
import { RESV, RESVAudio, RESV_FRAMES } from "./videos/resurvivor/RESV";
import { REF2, REF2Audio, REF2_FRAMES } from "./videos/reof2/REF2";
import { REOB, REOBAudio, REOB_FRAMES } from "./videos/reoutbreak/REOB";
import { REDCJ, REDCJAudio, REDCJ_FRAMES } from "./videos/redcjavier/REDCJ";
import { EOB, EOBAudio, EOB_FRAMES } from "./videos/eob/EOB";
import { TekIt, TekItAudio, TEKIT_FRAMES } from "./videos/tekit/TekIt";
import { Fire, FireAudio, FIRE_FRAMES } from "./videos/eof/Fire";
import { Yga, YgaAudio, YGA_FRAMES } from "./videos/yga/Yga";
import { LoveMeNot, LoveMeNotAudio, LMN_FRAMES } from "./videos/lmn/LoveMeNot";
import { LetDown, LetDownAudio, LD_FRAMES } from "./videos/letdown/LetDown";
import { Friends, FriendsAudio, FR_FRAMES } from "./videos/friends/Friends";
import { BackToFriends, BackToFriendsAudio, BTF_FRAMES } from "./videos/btf/BackToFriends";
import { ALittleDeath, ALittleDeathAudio, ALD_FRAMES } from "./videos/ald/ALittleDeath";
import { HotGirlBummer, HotGirlBummerAudio, HGB_FRAMES } from "./videos/hgb/HotGirlBummer";
import { TheCure, TheCureAudio, CURE_FRAMES } from "./videos/cure/TheCure";
import { Unethical, UnethicalAudio, UNET_FRAMES } from "./videos/unet/Unethical";
import { BestFriend, BestFriendAudio, BF_FRAMES } from "./videos/bf/BestFriend";
import { Idfc, IdfcAudio, IDFC_FRAMES } from "./videos/idfc/Idfc";
import { LittleDarkAge, LittleDarkAgeAudio, LDA_FRAMES } from "./videos/lda/LittleDarkAge";
import { NoSurprises, NoSurprisesAudio, NS_FRAMES } from "./videos/nosurp/NoSurprises";
import { Creep, CreepAudio, CR_FRAMES } from "./videos/creep/Creep";
import { LovelyM, LovelyMAudio, LOVELYM_FRAMES } from "./videos/lovelym/LovelyM";
import { Lovely3D, Lovely3DAudio, LOVELY3D_FRAMES } from "./videos/lovely3d/Lovely3D";
import { LovelyShort, LOVELY_FRAMES } from "./videos/lovely/Lovely";
import { DumontShort, DUMONT_FRAMES } from "./videos/dumont3d/Dumont";
import { MoldeExemplo, MoldeExemploAudio, MOLDEEXEMPLO_FRAMES } from "./videos/moldeexemplo/MoldeExemplo";
import { ExitMusic, ExitMusicAudio, EXITMUSIC_FRAMES } from "./videos/exitmusic/ExitMusic";
import { RedDead2, RedDead2Audio, REDDEAD2_FRAMES } from "./videos/reddead2/RedDead2";
import { Chemistry, ChemistryAudio, CHEMISTRY_FRAMES } from "./videos/chemistry/Chemistry";
// Cada desenho novo: copie templates/pisa/ (2D) ou templates/dumont3d/ (3D) para src/videos/<nome>/, renomeie e registre aqui.
export const Root: React.FC = () => (
  <>
    <Composition id="RE2" component={RE2} durationInFrames={RE2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RE2Audio" component={RE2Audio} durationInFrames={RE2_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="RE3" component={RE3} durationInFrames={RE3_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RE3Audio" component={RE3Audio} durationInFrames={RE3_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="RECV" component={RECV} durationInFrames={RECV_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RECVAudio" component={RECVAudio} durationInFrames={RECV_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="RE4" component={RE4} durationInFrames={RE4_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RE4Audio" component={RE4Audio} durationInFrames={RE4_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="RE5" component={RE5} durationInFrames={RE5_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RE5Audio" component={RE5Audio} durationInFrames={RE5_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="RE6" component={RE6} durationInFrames={RE6_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RE6Audio" component={RE6Audio} durationInFrames={RE6_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="RE7Audio" component={RE7Audio} durationInFrames={RE7_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="RE7" component={RE7} durationInFrames={RE7_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RE8Audio" component={RE8Audio} durationInFrames={RE8_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="RE8" component={RE8} durationInFrames={RE8_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RE9Audio" component={RE9Audio} durationInFrames={RE9_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="RE9" component={RE9} durationInFrames={RE9_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RE8SRAudio" component={RE8SRAudio} durationInFrames={RE8SR_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="RE8SR" component={RE8SR} durationInFrames={RE8SR_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="SH0Audio" component={SH0Audio} durationInFrames={SH0_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="SH0" component={SH0} durationInFrames={SH0_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TLOUAudio" component={TLOUAudio} durationInFrames={TLOU_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="TLOU" component={TLOU} durationInFrames={TLOU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TLOU2Audio" component={TLOU2Audio} durationInFrames={TLOU2_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="TLOU2" component={TLOU2} durationInFrames={TLOU2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TLOULBAudio" component={TLOULBAudio} durationInFrames={TLOULB_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="TLOULB" component={TLOULB} durationInFrames={TLOULB_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="REDAAudio" component={REDAAudio} durationInFrames={REDA_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="REDA" component={REDA} durationInFrames={REDA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RESVAudio" component={RESVAudio} durationInFrames={RESV_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="RESV" component={RESV} durationInFrames={RESV_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="REF2Audio" component={REF2Audio} durationInFrames={REF2_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="REF2" component={REF2} durationInFrames={REF2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="REOBAudio" component={REOBAudio} durationInFrames={REOB_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="REOB" component={REOB} durationInFrames={REOB_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="REDCJAudio" component={REDCJAudio} durationInFrames={REDCJ_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="REDCJ" component={REDCJ} durationInFrames={REDCJ_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TekIt" component={TekIt} durationInFrames={TEKIT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Fire" component={Fire} durationInFrames={FIRE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FireAudio" component={FireAudio} durationInFrames={FIRE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 60, musicFile: "musica.m4a" }} />
    <Composition id="Yga" component={Yga} durationInFrames={YGA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LoveMeNot" component={LoveMeNot} durationInFrames={LMN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LoveMeNotAudio" component={LoveMeNotAudio} durationInFrames={LMN_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.m4a" }} />
    <Composition id="LetDown" component={LetDown} durationInFrames={LD_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LetDownAudio" component={LetDownAudio} durationInFrames={LD_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.m4a" }} />
    <Composition id="Friends" component={Friends} durationInFrames={FR_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FriendsAudio" component={FriendsAudio} durationInFrames={FR_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.m4a" }} />
    <Composition id="BackToFriends" component={BackToFriends} durationInFrames={BTF_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BackToFriendsAudio" component={BackToFriendsAudio} durationInFrames={BTF_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="ALittleDeath" component={ALittleDeath} durationInFrames={ALD_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ALittleDeathAudio" component={ALittleDeathAudio} durationInFrames={ALD_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="HotGirlBummer" component={HotGirlBummer} durationInFrames={HGB_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="HotGirlBummerAudio" component={HotGirlBummerAudio} durationInFrames={HGB_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.m4a" }} />
    <Composition id="TheCure" component={TheCure} durationInFrames={CURE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TheCureAudio" component={TheCureAudio} durationInFrames={CURE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: true, musicStart: 40.0, musicFile: "musica.mp3" }} />
    <Composition id="Unethical" component={Unethical} durationInFrames={UNET_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="UnethicalAudio" component={UnethicalAudio} durationInFrames={UNET_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: true, musicStart: 30.8, musicFile: "musica.mp3" }} />
    <Composition id="BestFriend" component={BestFriend} durationInFrames={BF_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BestFriendAudio" component={BestFriendAudio} durationInFrames={BF_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: true, musicStart: 77.5, musicFile: "musica.mp3" }} />
    <Composition id="Idfc" component={Idfc} durationInFrames={IDFC_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="IdfcAudio" component={IdfcAudio} durationInFrames={IDFC_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: true, musicStart: 77.0, musicFile: "musica.mp3" }} />
    <Composition id="LittleDarkAge" component={LittleDarkAge} durationInFrames={LDA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LittleDarkAgeAudio" component={LittleDarkAgeAudio} durationInFrames={LDA_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: true, musicStart: 94.2, musicFile: "musica.mp3" }} />
    <Composition id="NoSurprises" component={NoSurprises} durationInFrames={NS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="NoSurprisesAudio" component={NoSurprisesAudio} durationInFrames={NS_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: true, musicStart: 48.3, musicFile: "musica.mp3" }} />
    <Composition id="Creep" component={Creep} durationInFrames={CR_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CreepAudio" component={CreepAudio} durationInFrames={CR_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: true, musicStart: 20.15, musicFile: "musica.mp3" }} />
    <Composition id="YgaAudio" component={YgaAudio} durationInFrames={YGA_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="TekItAudio" component={TekItAudio} durationInFrames={TEKIT_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="EOB" component={EOB} durationInFrames={EOB_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EOBAudio" component={EOBAudio} durationInFrames={EOB_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.m4a" }} />
    <Composition id="RE0" component={RE0} durationInFrames={RE0_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RE0Audio" component={RE0Audio} durationInFrames={RE0_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="RE1" component={RE1} durationInFrames={RE1_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RE1Audio" component={RE1Audio} durationInFrames={RE1_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="LovelyM" component={LovelyM} durationInFrames={LOVELYM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LovelyMAudio" component={LovelyMAudio} durationInFrames={LOVELYM_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: true, musicStart: 34 }} />
    <Composition id="Lovely3D" component={Lovely3D} durationInFrames={LOVELY3D_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Lovely3DAudio" component={Lovely3DAudio} durationInFrames={LOVELY3D_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: true, musicStart: 0 }} />
    <Composition id="LovelyShort" component={LovelyShort} durationInFrames={LOVELY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PisaShort" component={PisaShort} durationInFrames={PISA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Dumont3D" component={DumontShort} durationInFrames={DUMONT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BannerDemo" component={BannerDemo} durationInFrames={120} fps={30} width={1080} height={1920} />
    <Composition id="Cenarios" component={Cenarios} durationInFrames={NOMES.length + 1} fps={30} width={1080} height={1920} />
    <Composition id="EfeitosDemo" component={EfeitosDemo} durationInFrames={90} fps={30} width={1080} height={1920} />
    <Composition id="EstiloNandupal" component={EstiloNandupal} durationInFrames={NANDU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ChoroAnime" component={ChoroAnime} durationInFrames={CHORO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="OuvindoMusica" component={OuvindoMusica} durationInFrames={OUVINDO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TesteSombrio" component={TesteSombrio} durationInFrames={SOMBRIO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Vivo" component={Vivo} durationInFrames={VIVO_QUADROS} fps={30} width={1080} height={1920} />
    <Composition id="MoldeExemplo" component={MoldeExemplo} durationInFrames={MOLDEEXEMPLO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MoldeExemploAudio" component={MoldeExemploAudio} durationInFrames={MOLDEEXEMPLO_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: true, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="Folha" component={Folha} durationInFrames={1} fps={30} width={1800} height={1000} defaultProps={{ imgs: [] as string[], rotulos: [] as string[], colunas: 4, titulo: "", corte: [0, 1] as [number, number] }} calculateMetadata={({ props }) => tamanhoFolha(props.imgs.length || 1, props.colunas, props.corte)} />
    <Composition id="ExitMusic" component={ExitMusic} durationInFrames={EXITMUSIC_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ExitMusicAudio" component={ExitMusicAudio} durationInFrames={EXITMUSIC_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: true, musicStart: 137.7, musicFile: "musica.mp3" }} />
    <Composition id="RedDead2" component={RedDead2} durationInFrames={REDDEAD2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RedDead2Audio" component={RedDead2Audio} durationInFrames={REDDEAD2_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: false, musicStart: 0, musicFile: "musica.mp3" }} />
    <Composition id="Chemistry" component={Chemistry} durationInFrames={CHEMISTRY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ChemistryAudio" component={ChemistryAudio} durationInFrames={CHEMISTRY_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ musica: true, musicStart: 116.4, musicFile: "musica.mp3" }} />
    <Composition id="Elenco" component={Elenco} durationInFrames={4} fps={30} width={1080} height={1920} />
    <Still id="Capa" component={Capa} width={1080} height={1920} defaultProps={capaPadrao} />
    <Still id="CapaGame" component={CapaGame} width={1080} height={1920} defaultProps={capaGamePadrao} />
    <Still id="CapaShort" component={CapaShort} width={1080} height={1920} defaultProps={capaShortPadrao} />
  </>
);
