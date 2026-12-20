// Renders every docs/diagrams/<name>.ts to docs/diagrams/<name>.svg.
// `--check` renders in memory and fails if a committed SVG is missing or stale.
import { readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = resolve(import.meta.dirname, '../diagrams');
const check = process.argv.includes('--check');
const sources = (await readdir(dir)).filter((file) => file.endsWith('.ts')).sort();

// diagrams-js names nodes with fresh random ids on every run. Renumbering them in order of
// appearance keeps the SVG identical until the diagram itself changes.
function stableIds(svg: string): string {
  const ids = new Map<string, string>();
  return svg.replace(/\b[a-z0-9]{8}_[a-z0-9]{9}\b/g, (id) => {
    if (!ids.has(id)) ids.set(id, `n${ids.size + 1}`);
    return ids.get(id)!;
  });
}

let stale = 0;
for (const source of sources) {
  const module = await import(pathToFileURL(join(dir, source)).href);
  if (typeof module.default?.render !== 'function') {
    throw new Error(`${source} must \`export default\` a Diagram`);
  }
  const svg = stableIds(await module.default.render({ embedData: false }));
  const target = join(dir, source.replace(/\.ts$/, '.svg'));
  const current = await readFile(target, 'utf8').catch(() => null);
  if (current === svg) continue;
  if (check) {
    stale++;
    console.error(`stale: ${target} (run \`moon run docs:diagrams\`)`);
  } else {
    // Write then rename, so `docs:serve` never reads a half-written file.
    await writeFile(`${target}.tmp`, svg);
    await rename(`${target}.tmp`, target);
    console.log(`wrote ${target}`);
  }
}
if (stale) process.exit(1);
