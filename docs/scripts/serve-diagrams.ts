// `moon run docs:serve`: browse the rendered diagrams with pan and zoom. Open pages reload a
// diagram as soon as its SVG changes on disk, e.g. after `moon run docs:diagrams`.
import { watch } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import Fastify from 'fastify';

const dir = resolve(import.meta.dirname, '../diagrams');
const viewer = await readFile(join(import.meta.dirname, 'viewer.html'), 'utf8');
const host = process.env['DIAGRAMS_HOST'] || '127.0.0.1';
const port = Number(process.env['DIAGRAMS_PORT'] || 8790);

// Only names we generated; keeps requests inside the diagrams folder.
const NAME = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const svgNames = async () =>
  (await readdir(dir))
    .filter((file) => file.endsWith('.svg'))
    .map((file) => file.slice(0, -'.svg'.length))
    .filter((name) => NAME.test(name))
    .sort();

// Server-sent events to every open page. A write fires several fs events, so wait for quiet.
const clients = new Set<(name: string) => void>();
const pending = new Map<string, NodeJS.Timeout>();
watch(dir, (_event, file) => {
  if (!file?.endsWith('.svg')) return;
  const name = file.slice(0, -'.svg'.length);
  if (!NAME.test(name)) return;
  clearTimeout(pending.get(name));
  pending.set(
    name,
    setTimeout(() => {
      pending.delete(name);
      for (const send of clients) send(name);
    }, 100),
  );
});

const app = Fastify({ logger: { level: 'warn' } });

app.get('/', async (_request, reply) => {
  const names = await svgNames();
  const items = names.map((name) => `<li><a href="/view/${name}">${name}</a></li>`).join('');
  return reply
    .type('text/html')
    .send(
      `<!doctype html><meta charset="utf-8"><title>Diagrams</title>` +
        `<style>body{font:16px system-ui;margin:2rem;color-scheme:light dark}</style>` +
        `<h1>Diagrams</h1><ul>${items || '<li>None rendered yet: run moon run docs:diagrams</li>'}</ul>` +
        `<script>new EventSource('/events').onmessage = () => location.reload();</script>`,
    );
});

app.get<{ Params: { name: string } }>('/view/:name', async (request, reply) => {
  if (!NAME.test(request.params.name)) return reply.code(404).send();
  return reply.type('text/html').send(viewer);
});

app.get<{ Params: { file: string } }>('/svg/:file', async (request, reply) => {
  const name = request.params.file.replace(/\.svg$/, '');
  if (!NAME.test(name)) return reply.code(404).send();
  try {
    const svg = await readFile(join(dir, `${name}.svg`));
    return reply.type('image/svg+xml').header('cache-control', 'no-store').send(svg);
  } catch {
    return reply.code(404).send();
  }
});

app.get('/events', (request, reply) => {
  reply.hijack();
  reply.raw.writeHead(200, {
    'content-type': 'text/event-stream',
    'cache-control': 'no-store',
    connection: 'keep-alive',
  });
  reply.raw.write(': connected\n\n');
  const send = (name: string) => reply.raw.write(`data: ${name}\n\n`);
  clients.add(send);
  // Proxies and browsers drop idle streams; a comment every 30 s keeps it open.
  const keepAlive = setInterval(() => reply.raw.write(': ping\n\n'), 30_000);
  request.raw.on('close', () => {
    clearInterval(keepAlive);
    clients.delete(send);
  });
});

await app.listen({ host, port });
console.log(`Diagrams: http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
