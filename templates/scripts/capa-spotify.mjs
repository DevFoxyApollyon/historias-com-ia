// Baixa a foto da música no Spotify para a capa de música (Still "Capa").
// Uso (em templates/): node scripts/capa-spotify.mjs <nome> <link da faixa no Spotify>
// Ex.: node scripts/capa-spotify.mjs love-me-not https://open.spotify.com/track/1UNEuG9DYOWiikf00ayr52
// Grava public/<nome>/spotify.jpg (640x640) e põe "spotify" (e "titulo", se faltar) no public/<nome>/capa.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [nome, link] = process.argv.slice(2);
if (!nome || !link || !/open\.spotify\.com\/(intl-[a-z]+\/)?track\//.test(link)) {
  console.error("uso: node scripts/capa-spotify.mjs <nome> https://open.spotify.com/track/<id>");
  process.exit(1);
}
const url = link.split("?")[0];
const info = await (await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`)).json();
if (!info.thumbnail_url) { console.error("o Spotify não devolveu foto para", url); process.exit(1); }
// a foto do oEmbed vem em 300 px; o mesmo id com o prefixo b273 é a de 640 px
const grande = info.thumbnail_url.replace("ab67616d00001e02", "ab67616d0000b273");
let res = await fetch(grande);
if (!res.ok) res = await fetch(info.thumbnail_url);
const pasta = join(process.cwd(), "public", nome);
mkdirSync(pasta, { recursive: true });
writeFileSync(join(pasta, "spotify.jpg"), Buffer.from(await res.arrayBuffer()));
const arq = join(pasta, "capa.json");
const capa = existsSync(arq) ? JSON.parse(readFileSync(arq, "utf8")) : {};
capa.spotify = `${nome}/spotify.jpg`;
capa.titulo ??= info.title;
delete capa.estilo; // estilos antigos da capa de música não existem mais
writeFileSync(arq, JSON.stringify(capa, null, 2) + "\n");
console.log(`foto: public/${nome}/spotify.jpg  |  capa.json atualizado (${info.title})`);
