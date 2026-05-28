// Post-build step: inline the bundled JS into dist/index.html so the result
// is a single file that works when opened directly from `file://`.
//
// Browsers refuse to load <script type="module" src="..."> from file:// (CORS),
// but inline modules are fine. We also strip `type="module"` for the inline
// version since it's no longer an external request that needs deferred-load
// semantics — the bundled code is plain UMD-free ES2020 that runs top-down.

import { readFileSync, writeFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const html = readFileSync(join(DIST, 'index.html'), 'utf8');

const scriptMatch = html.match(/<script[^>]*src="([^"]+)"[^>]*><\/script>/);
if (!scriptMatch) {
  console.error('No external <script src> found in dist/index.html — nothing to inline.');
  process.exit(0);
}
const scriptSrc = scriptMatch[1].replace(/^\.\//, '');
const scriptPath = join(DIST, scriptSrc);
const code = readFileSync(scriptPath, 'utf8');

// Inline modules execute deferred and in module scope, which we still want
// (lets `import.meta` work and gives top-level await — though we don't use it).
//
// IMPORTANT: use a function replacement so `$&`, `$1`, etc. in the bundled JS
// are NOT interpreted as String.replace special patterns. Three.js bundles
// contain plenty of `$` characters.
//
// Also escape any `</script>` literal in the JS to `<\/script>` so the HTML
// parser does not close the inline script tag early.
const safeCode = code.replace(/<\/script>/gi, '<\\/script>');
const inlined = html.replace(
  scriptMatch[0],
  () => `<script type="module">\n${safeCode}\n</script>`,
);
writeFileSync(join(DIST, 'index.html'), inlined);

// Clean up the now-unused assets directory.
function rmrf(p) {
  const st = statSync(p);
  if (st.isDirectory()) {
    for (const f of readdirSync(p)) rmrf(join(p, f));
    rmSync(p, { recursive: true, force: true });
  } else {
    rmSync(p, { force: true });
  }
}
try { rmrf(join(DIST, 'assets')); } catch {}

const sz = (readFileSync(join(DIST, 'index.html'))).length;
console.log(`✓ inlined ${scriptSrc} → dist/index.html (${(sz / 1024).toFixed(1)} KB)`);
