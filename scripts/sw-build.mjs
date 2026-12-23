// Schreibt die Prüfsumme aller App-Dateien in app/sw.js. Ändert sich eine Datei, ändert sich
// damit sw.js, und installierte Apps holen die neue Version. Aufruf: npm run sw
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const APP = new URL('../app/', import.meta.url);
const BUILD_LINE = /const BUILD = '([^']*)';/;

/**
 * Dateien aus der ASSETS-Liste (ohne «./») in fester Reihenfolge prüfen.
 * @param {string} sw Inhalt von sw.js
 */
export async function assetHash(sw) {
  const files = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).sort();
  const hash = createHash('sha256');
  for (const f of new Set(files)) {
    hash.update(`${f}\0`);
    hash.update(await readFile(new URL(f, APP)));
  }
  return hash.digest('hex').slice(0, 12);
}

/** @param {string} sw */
export const currentBuild = (sw) => BUILD_LINE.exec(sw)?.[1] ?? '';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL('sw.js', APP);
  const sw = await readFile(file, 'utf8');
  const build = await assetHash(sw);
  await writeFile(file, sw.replace(BUILD_LINE, `const BUILD = '${build}';`));
  console.log(build === currentBuild(sw) ? `Unverändert: ${build}` : `Neue Prüfsumme: ${build}`);
}
