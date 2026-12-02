// Subtitles and yellow labels are personal content (the narration), so they are NOT in git:
// each video reads them from templates/public/<nome>/texto.json (public/ is gitignored), written by
// scripts/legendas.py (subs) plus the labels from the roteiro. Format: { "labels": [[a, b, "TEXTO"]], "subs": [[t, "frase"]] }.
import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

export type Texto = { labels: [number, number, string][]; subs: [number, string][] };
const EMPTY: Texto = { labels: [], subs: [] };

/** loads public/<nome>/texto.json once (empty text if the file is missing) */
export const useTexto = (nome: string): Texto => {
  const [t, setT] = useState<Texto>(EMPTY);
  const [h] = useState(() => delayRender("texto " + nome));
  useEffect(() => {
    fetch(staticFile(nome + "/texto.json"))
      .then((r) => (r.ok ? r.json() : EMPTY))
      .catch(() => EMPTY)
      .then((j: Texto) => { setT({ labels: j.labels ?? [], subs: j.subs ?? [] }); continueRender(h); });
  }, [h, nome]);
  return t;
};
