// Copy the Pyodide runtime into public/ so Python runs fully offline, from our
// own origin, with no CDN dependency. Only the files loadPyodide needs at boot.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const src = dirname(require.resolve('pyodide/package.json'));
const dest = new URL('../public/pyodide/', import.meta.url).pathname;
const files = ['pyodide.mjs', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];

mkdirSync(dest, { recursive: true });
for (const f of files) {
  const from = join(src, f);
  if (!existsSync(from)) throw new Error(`pyodide is missing ${f}; reinstall dependencies`);
  cpSync(from, join(dest, f));
}
console.log(`pyodide runtime copied to public/pyodide (${files.length} files)`);
