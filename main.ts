// Indigo Thread hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output folder
// and writes dossier.json with the kit's vendored library, so the judge
// reads exactly the game that ships here. Run locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The scorer's caps: dossier text, screenshot count/size, game tree size.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(root, name);
  if (!existsSync(from)) throw new Error(`entry is missing ${name}/ beside main.ts`);
  cpSync(from, join(output, name), { recursive: true });
}

mkdirSync(output, { recursive: true });
copyTree("game");
copyTree("screenshots");

try {
  const dossier = buildDossier(output, caps);
  writeFileSync(join(output, "dossier.json"), dossier);
  console.log(`Indigo Thread handed in: dossier.json ${dossier.length} bytes`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`dossier refused: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
