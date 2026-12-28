// Gera a narração de um vídeo no ElevenLabs, sempre com a mesma voz e os mesmos ajustes do tipo (scripts/voz.json).
// Lê o bloco "Texto da narração" do roteiro (roteiros/<tipo>/<nome>.md) e grava:
//   ../audio/<games|musica|terror>/<nome>/narracao.mp3 e palavras.json ([[ini, fim, "palavra"], ...], igual ao do Whisper)
//   public/<nome>/narracao.mp3 (para o Remotion)
// As chaves ficam só no .env / variáveis ELEVENLABS_API_KEY, _2, _3... (nunca no código nem no git).
// Uso (em templates/):
//   node scripts/narrar.mjs --vozes          lista as vozes da sua conta (nome e voice_id)
//   node scripts/narrar.mjs --creditos       créditos que sobram em cada conta
//   node scripts/narrar.mjs <nome>           gera a narração do roteiro <nome>
//   node scripts/narrar.mjs <nome> --tipo games   força o tipo (senão vem da pasta do roteiro)
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// As chaves vêm do .env na raiz do repositório (criado por `npx @elevenlabs/cli onboard init`, fora do git).
// Várias contas: ELEVENLABS_API_KEY, ELEVENLABS_API_KEY_2, ELEVENLABS_API_KEY_3... Quando os créditos de uma acabam,
// o script passa sozinho para a próxima.
const env = join(dirname(fileURLToPath(import.meta.url)), "..", "..", ".env");
if (existsSync(env)) process.loadEnvFile(env); // não sobrescreve o que já está na variável de ambiente

const API = "https://api.elevenlabs.io/v1";
const chaves = ["", ..."23456789"].map((n) => process.env[`ELEVENLABS_API_KEY${n ? "_" + n : ""}`]).filter(Boolean);
if (!chaves.length) {
  console.error("Falta a chave ELEVENLABS_API_KEY. Na raiz do repositório: npx -y @elevenlabs/cli@latest onboard init");
  process.exit(1);
}
const cab = (chave) => ({ "xi-api-key": chave, "Content-Type": "application/json" });
const H = cab(chaves[0]);
// créditos que acabaram ou chave recusada: tenta a próxima conta
const pular = (status, corpo) => status === 401 || status === 402 || (status === 429 && /quota/i.test(corpo));
const args = process.argv.slice(2);

if (args[0] === "--creditos") {
  for (const [k, chave] of chaves.entries()) {
    const r = await fetch(`${API}/user/subscription`, { headers: cab(chave) });
    if (!r.ok) { console.log(`conta ${k + 1}: erro ${r.status}`); continue; }
    const u = await r.json();
    const quando = u.next_character_count_reset_unix ? new Date(u.next_character_count_reset_unix * 1000).toLocaleDateString("pt-BR") : "?";
    console.log(`conta ${k + 1}: ${u.character_limit - u.character_count} de ${u.character_limit} créditos (renova ${quando})`);
  }
  process.exit(0);
}

if (args[0] === "--vozes") {
  const r = await fetch(`${API}/voices`, { headers: H });
  if (!r.ok) { console.error("ElevenLabs respondeu", r.status, await r.text()); process.exit(1); }
  for (const v of (await r.json()).voices) console.log(`${v.voice_id}  ${v.name}  (${v.category ?? ""})`);
  process.exit(0);
}

const nome = args[0];
if (!nome) { console.error("uso: node scripts/narrar.mjs <nome> [--tipo games|musica|terror]  |  --vozes"); process.exit(1); }
const raiz = join(process.cwd(), "..");

// roteiro e tipo
const pastaRot = join(raiz, "roteiros");
const rot = readdirSync(pastaRot, { withFileTypes: true }).filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(join(pastaRot, d.name)).filter((f) => f.endsWith(".md")).map((f) => join(pastaRot, d.name, f)))
  .find((f) => basename(f) === `${nome}.md`);
if (!rot) { console.error(`sem roteiro roteiros/*/${nome}.md`); process.exit(1); }
const iTipo = args.indexOf("--tipo");
const pastaDoRot = basename(join(rot, ".."));
const tipo = iTipo > 0 ? args[iTipo + 1] : ["musica", "terror"].includes(pastaDoRot) ? pastaDoRot : "games";

// bloco "Texto da narração" (primeiro bloco de código depois do cabeçalho)
const linhas = readFileSync(rot, "utf8").split(/\r?\n/);
const h = linhas.findIndex((l) => /^##\s*Texto da narra/i.test(l));
const ini = linhas.findIndex((l, k) => k > h && l.startsWith("```"));
const fim = linhas.findIndex((l, k) => k > ini && l.startsWith("```"));
if (h < 0 || ini < 0 || fim < 0) { console.error("o roteiro não tem o bloco \"Texto da narração\""); process.exit(1); }
// uma frase por linha no roteiro; no áudio vira texto corrido (o ElevenLabs faz a pausa pela pontuação)
const texto = linhas.slice(ini + 1, fim).map((l) => l.trim()).filter(Boolean).join(" ");

// voz do tipo
const cfg = JSON.parse(readFileSync(join(process.cwd(), "scripts", "voz.json"), "utf8"))[tipo];
if (!cfg?.voice_id) { console.error(`preencha "voice_id" de "${tipo}" em scripts/voz.json (veja com --vozes)`); process.exit(1); }

// A voz (Guilherme - Direct and Neutral) é da biblioteca do ElevenLabs: se a conta ainda não tem, adiciona sozinho.
async function vozNaConta(chave) {
  const t = await fetch(`${API}/voices/${cfg.voice_id}`, { headers: cab(chave) });
  if (t.ok) return cfg.voice_id;
  const nomeVoz = cfg.nome_voz ?? "Guilherme - Direct and Neutral";
  const b = await fetch(`https://api.elevenlabs.io/v1/shared-voices?page_size=30&search=${encodeURIComponent(nomeVoz.split(" ")[0])}`, { headers: cab(chave) });
  const lista = b.ok ? (await b.json()).voices ?? [] : [];
  const v = lista.find((x) => x.voice_id === cfg.voice_id) ?? lista.find((x) => x.name === nomeVoz);
  if (!v) { console.log(`a voz "${nomeVoz}" não apareceu na biblioteca desta conta`); return cfg.voice_id; }
  const a = await fetch(`${API}/voices/add/${v.public_owner_id}/${v.voice_id}`, {
    method: "POST", headers: cab(chave), body: JSON.stringify({ new_name: nomeVoz }),
  });
  if (!a.ok) { console.log(`não deu para adicionar a voz (${a.status}): ${await a.text()}`); return cfg.voice_id; }
  const id = (await a.json()).voice_id ?? cfg.voice_id;
  console.log(`voz "${nomeVoz}" adicionada em "My Voices" desta conta`);
  return id;
}

let r, erro = "";
for (const [k, chave] of chaves.entries()) {
  const vozId = await vozNaConta(chave);
  r = await fetch(`${API}/text-to-speech/${vozId}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST", headers: cab(chave),
    body: JSON.stringify({ text: texto, model_id: cfg.model_id, voice_settings: cfg.voice_settings, seed: cfg.seed, language_code: "pt" }),
  });
  if (r.ok) { if (k) console.log(`usando a conta ${k + 1} do ElevenLabs`); break; }
  erro = await r.text();
  if (!pular(r.status, erro)) break;
  console.log(`conta ${k + 1} do ElevenLabs sem créditos ou recusada (${r.status}); tentando a próxima`);
}
if (!r.ok) { console.error("ElevenLabs respondeu", r.status, erro); process.exit(1); }
const out = await r.json();

// palavras com tempo, a partir do alinhamento por letra
const al = out.alignment ?? out.normalized_alignment;
const palavras = [];
let w = "", t0 = 0, t1 = 0;
al.characters.forEach((c, k) => {
  if (/\s/.test(c)) { if (w) palavras.push([+t0.toFixed(3), +t1.toFixed(3), w]); w = ""; return; }
  if (!w) t0 = al.character_start_times_seconds[k];
  w += c; t1 = al.character_end_times_seconds[k];
});
if (w) palavras.push([+t0.toFixed(3), +t1.toFixed(3), w]);

const pastaAudio = join(raiz, "audio", tipo, nome);
mkdirSync(pastaAudio, { recursive: true });
const mp3 = join(pastaAudio, "narracao.mp3");
if (existsSync(mp3)) copyFileSync(mp3, join(pastaAudio, `narracao_antiga_${Date.now()}.mp3`)); // nunca apaga a anterior
writeFileSync(mp3, Buffer.from(out.audio_base64, "base64"));
writeFileSync(join(pastaAudio, "palavras.json"), JSON.stringify(palavras));
const pub = join(process.cwd(), "public", nome);
mkdirSync(pub, { recursive: true });
copyFileSync(mp3, join(pub, "narracao.mp3"));
const dur = palavras.length ? palavras[palavras.length - 1][1] : 0;
console.log(`narração (${tipo}): audio/${tipo}/${nome}/narracao.mp3  ${dur.toFixed(1)} s, ${palavras.length} palavras  |  public/${nome}/narracao.mp3`);
