# Docs

- [Adding a project in any language](monorepo.md)
- [Restructuring for TypeScript libraries shared across apps](IN_CASE_OF_LIB.md)

## Diagrams

Diagrams are code, written with [diagrams-js](https://diagrams-js.hatemhosny.dev), a TypeScript
port of Python's [diagrams](https://diagrams.mingrammer.com). Each `diagrams/<name>.ts` renders
to `diagrams/<name>.svg`, which Markdown can embed:

```md
![qdify, hosted locally](diagrams/qdify-local.svg)
```

![qdify, hosted locally](diagrams/qdify-local.svg)

### Add or change one

1. Create `diagrams/<name>.ts` that `export default`s a `Diagram`. Copy
   [qdify-local.ts](diagrams/qdify-local.ts) to start.
2. Render it, and commit the `.ts` and the `.svg` together:

   ```sh
   moon run docs:diagrams
   ```

`moon run :test` fails if a committed SVG doesn't match its source.

The first time, install the docs' own workspace with `pnpm --dir docs install`. Rendering
needs no system Graphviz: diagrams-js bundles a WebAssembly build.

### View them while you work

```sh
moon run docs:serve   # http://127.0.0.1:8790
```

It lists the rendered diagrams and opens each with pan and zoom: drag to pan, scroll or
pinch to zoom around the pointer, and use the toolbar or the keys `+`, `-`, `0` (fit) and
`1` (actual size). Double-click fits. An open page reloads a diagram whenever its SVG
changes on disk, for example after `moon run docs:diagrams` in another terminal, and keeps
your pan and zoom. Set `DIAGRAMS_HOST` or `DIAGRAMS_PORT` to change where it listens.

### Writing diagrams

```ts
import { Diagram, Edge } from 'diagrams-js';
import { Lambda } from 'diagrams-js/aws/compute';
import { Dynamodb } from 'diagrams-js/aws/database';

const diagram = Diagram('Title', { direction: 'LR' }); // or TB, BT, RL
const group = diagram.cluster('A box around nodes');
const fn = group.add(Lambda('scheduler'));
const table = diagram.add(Dynamodb('tasks'));
fn.to(Edge({ label: 'query due tasks' }), table); // also .from(), .with(), arrays

export default diagram;
```

- Node icons are imported by provider and category: `diagrams-js/aws/compute`,
  `diagrams-js/onprem/client`, `diagrams-js/programming/language`, and so on. The type
  definitions under `node_modules/diagrams-js/dist/providers/` list every node.
- `Node('label')` from `diagrams-js` is a plain node without an icon.
- `\n` in a label breaks the line.
- Edge options include `color`, `style` (`dashed`, `dotted`, `bold`) and `label`.

The renderer ([render-diagrams.ts](scripts/render-diagrams.ts)) renumbers the ids diagrams-js
generates at random, so an SVG changes only when its diagram does. Node runs these `.ts` files
directly, so stick to syntax it can strip: no `enum` or `namespace`.
