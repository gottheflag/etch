# Development

```sh
pnpm install
pnpm check            # typecheck, tests, tree-shaking and size check, build
pnpm test             # node:test suite
pnpm test:treeshake   # namespaces stay independent in bundles, within size budgets
pnpm bench            # timings of the hot paths (ROUNDS=… for more runs)
```

## How results are verified

- **Exact geometry.** Stroke outlines are checked against the set of points
  within half the width of the path on dense grids; clean outlines,
  offsets and variable strokes by fuzz tests on their boundary distance.
- **Fuzz suites with seeds.** Pathfinder results are compared with the
  operands' own winding numbers at millions of points (random curves,
  blobs, stars, self-crossing shapes, coincident edges); computational
  geometry checks Delaunay's empty circles, Euler counts and area
  conservation.
- **Against renderers.** `pnpm test:visual out.png` pixel-compares stroke
  outlines with Chromium (`PLAYWRIGHT_MODULE=…`; `FUZZ=200 SEED=7` adds
  random cases, `CLEAN=1` checks `clean: true`).
  `pnpm test:visual:pathfinder out.png` compares Pathfinder results with
  librsvg (`SHARP_MODULE=…`). `pnpm test:visual:effect out.html` draws
  every effect on a few shapes for review by eye.
- **Stability.** Repeated rotations, boolean operations, moves far from the
  origin and simplification must not accumulate error.

`pnpm bench` prints the median and the fastest of its rounds; compare the
fastest across commits. `scripts/treeshake.ts` holds a gzip size budget for
each entry point: growing past it fails the check until the budget is
raised on purpose.

## Code style

- Folder layout as in [architecture](architecture.md#source-layout):
  `index.ts` re-exports by name (no `export *`), `options.ts` and
  `types.ts` hold the folder's options and types, every other file is code
  for one function (or one small family), and a concept that needs more
  than one file gets a folder. Shared vector arithmetic lives in
  `math/vector.ts`; do not define local copies.
- Every exported symbol has a JSDoc comment saying what it does, its units
  and defaults; comments explain why, not what.
- Vertical layout: one declaration per `const` / `let`, braces on every
  body, one statement per line, a blank line around blocks and before
  `return`, and parameter, argument, object and array lists one item per
  line once a line passes 80 columns. Tabs for indentation, spaces inside
  brackets (`list[ 0 ]`, `[ a, b ]`), double quotes.

## Releasing

1. Bump `version` in `package.json` and add a section to `CHANGELOG.md`.
2. Publish a GitHub release tagged `v<version>` (for example `v0.1.0`).
3. The **Publish** workflow checks that the tag matches `package.json`,
   runs `pnpm check` and publishes to npm with provenance (pre-releases go
   to the `next` tag). It needs an `NPM_TOKEN` repository secret.
