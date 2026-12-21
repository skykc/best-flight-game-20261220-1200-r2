// main.ts — penyerahan entry KABUT PUNCAK AGUNG ke grader make.fun.
// Tugasnya sempit dan deterministik: salin game/ dan screenshots/ dari repo
// ini ke direktori output, lalu tulis dossier.json memakai buildDossier dari
// vendor kit. Semua path dihitung relatif terhadap file ini (import.meta.url)
// supaya program jalan dari cwd mana pun, termasuk repo read-only.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

// Akar repo = folder tempat main.ts berada, bukan cwd pemanggil.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// Tujuan penyerahan: /output di grader, MAKEFUN_OUTPUT_DIR di luar grader.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Mengosongkan isi direktori output satu per satu tanpa menghapus
// direktorinya sendiri (di grader /output adalah mount yang harus tetap ada).
function clearOutputContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

// Menyalin satu folder repo ke output dengan nama yang sama.
function copyRepoFolder(name: string): void {
  const source = join(repoRoot, name);
  if (!existsSync(source)) {
    throw new Error(`folder ${name}/ tidak ditemukan di repo`);
  }
  cpSync(source, join(outputDir, name), { recursive: true });
}

// Dossier dibangun dari isi output yang baru disalin, dengan batas teks dan
// screenshot sesuai aturan bounty, lalu ditulis sebagai dossier.json.
function writeDossier(): void {
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
  });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
}

clearOutputContents(outputDir);
copyRepoFolder("game");
copyRepoFolder("screenshots");
writeDossier();
console.log("KABUT PUNCAK AGUNG: game, screenshots, dan dossier.json tertulis ke output.");
