# Architecture

Etch is the geometry kernel of a vector design tool: it owns everything
about SVG data and the math on it, and nothing about pixels, input devices
or UI. It is pure TypeScript with no DOM access, so the same code runs in
an editor's main thread, in a worker, on a server or in tests.

In the GTF design app, the editor keeps the document model (layers, styles,
selection, undo) and stores each object's geometry as a `CurvePath` or path
data. Tools turn pointer input (from `orbit`) into calls to etch and write
the results back; `uix` provides the UI and `font` builds icon fonts on
etch.

## Two levels of API

```
 high level   @gottheflag/etch
              SVG · Path · Stroke · Geometry · Pathfinder · Transform
              Edit · Shape · Layout · Effect · Trace
                  │ thin wrappers: take any path input, return Path objects
 low level    @gottheflag/etch/{svg, path, geometry, stroke, pathfinder,
                                transform, edit, shapes, layout, effects,
                                trace,
                                xml, math}
              plain data in, plain data out (strings, segments, CurvePath)
```

- **`SVG`** owns a document: the tree (parsed once, on first use) and
  geometry extraction.
- **`Path`** owns path data. It is immutable and caches each representation
  (segments, contours, curves, AST, string) the first time it is asked for;
  operations read a `Path`'s cached curves, so it is parsed once.
- **Namespaces** (`Stroke`, `Geometry`, …) are module namespaces
  (`src/<module>/api/`). Each function wraps one low-level function and
  turns its `CurvePath` into a `Path`; no algorithm exists twice.

Low-level functions never mutate their inputs and accept any `PathInput`
(a `Path`, path data, segments, contours or a `CurvePath`).

## Source layout

```
src/
  index.ts          high-level entry: SVG, Path, namespaces, core types
  types.ts          shared public types (Segment, Contour, Vector, …)
  options.ts        options of the high-level entry (ExtractOptions)
  math/             numbers, vectors, exact predicates,
    bezier/         cubic evaluation, splitting, roots, length, arcs
  xml/              tolerant XML tokenizer, entities, escaping, attributes
  path/             path data: tokenize, expand, arcs, AST, serialize, Path
  geometry/         CurvePath model, continuity, deviation, nesting,
    arc/ curve/     exact arcs and single-curve math
    convert/        CurvePath from and to path data, segments, contours
    measure/        bounds, area, length, nearest point, winding
    intersect/      curve–curve and path intersections
    recognize/      arcs and primitives in approximate paths
    shape-analysis/ symmetry and similarity
    validate/       validation and repair
    compute/        hulls, Delaunay, Voronoi, triangulation, medial axis, …
  svg/              SVG class, document tree, shape elements, viewBox
  stroke/           outline stroke, dashes, brushes, patterns,
    outline/        the stroker: offsets, joins, caps
    variable/       variable-width strokes
    profiles/       width profiles
  pathfinder/       overlap and collisions,
    arrangement/    the planar arrangement behind every operation
    operations/     unite, subtract, divide, trim, slice, …
    regions/        the region graph (Shape Builder)
    link/           linking pieces into contours
  transform/        warp,
    matrix/         affine matrices
    deform/         envelope, mesh, perspective, bend, wave, polar, …
    morph/          morph and blend
  edit/             anchors, scissors, simplify, offset, curve editing,
    fit/            least-squares cubic fitting
  shape/            shape generators
  layout/           align, distribute, snap
  effect/           split, distort, fill, stylize and repeat effects,
    split/ distort/ fill/ stylize/ repeat/
  trace/            bitmaps, colours, silhouettes, centre lines, sketches,
    image/          pixels, ink fields, thresholds, quantization
    primitives/     circles, ellipses, rectangles and polygons in loops
```

Every folder follows the same rules, so where a thing lives never has to
be guessed:

- `index.ts` only re-exports: it lists the folder's public names, by name.
- `options.ts` holds the option interfaces of the folder's functions, and
  `types.ts` its other types (results, records, internal shapes).
- Every other file is code only: one public function with its private
  helpers, named after what it does (`split-at.ts`, `convex-hull.ts`). A
  family of small functions that belong together (curve evaluation, vector
  arithmetic, matrix constructors) shares one file named for the family.
- A concept that needs more than one file gets a folder of its own, with
  the same layout (`transform/deform/polar/{index,options,warp,inverse}.ts`).
- `api/` is the folder of a high-level namespace: thin wrappers grouped by
  topic, their types, and an `index.ts` that is the namespace.

Dependencies point down: `math` ← `path` ← `geometry` ← `pathfinder` ←
`stroke` ← `edit`, with `transform`, `shapes`, `layout` and `trace` on top
of `geometry`, and `effects` on top of them all. Two exceptions are
deliberate: geometry's shape analysis uses the plain matrix helpers of
`transform/matrix/`, and the stroker's variable widths reuse the
least-squares fitter of `edit/fit/`.

## The working model: `CurvePath`

```ts
type CurvePath = Array<{ start: Vector; curves: Curve[]; closed: boolean }>;

interface Curve {
	p0: Vector;
	p1: Vector;
	p2: Vector;
	p3: Vector;
	line?: boolean;
	arc?: ArcInfo;
}
```

- Every segment is a cubic. Lines carry `line: true` (control points on
  the chord) so algorithms treat them exactly; quadratics are stored
  exactly by degree elevation.
- Joints are exact: `curves[i].p0` equals `curves[i - 1].p3`.
- `toPathData`, `toSegments` and `toContours` convert back.

**Arcs.** A curve may carry `arc`: the exact elliptical arc it traces, in
pieces of at most a quarter turn, next to the standard cubic approximation
of that arc (within about 0.03 % of the radius). Evaluation, splitting,
bounds, length, intersections, Pathfinder and affine transforms dispatch on
`arc` and use the exact arc (on an arc curve `t` is proportional to the
angle); output is written back as `A` commands. Code that only knows
cubics (the stroker, offsetting) works on the approximation, within its own
tolerance. Anything that edits control points by hand drops `arc`.

**Locations.** Points on a path are addressed by `PathLocation { contour,
curve, t }`: hit testing and measurement produce them, editing consumes
them.

## Numeric tolerance policy

- Intersections are refined to machine precision (Newton on both curves);
  coincidence uses a scale-aware tolerance of `1e-9 ×` the largest
  coordinate magnitude.
- Boolean operations move the operands next to the origin before computing
  and move the results back, so tolerances follow the size of the geometry,
  not its position. Vertices closer than `1e-7 ×` the local magnitude merge.
- Orientation and in-circle decisions use exact predicates (`orient2d`,
  `crossSign`, `incircle` in `./math`).
- Approximations (stroke offsets, fitting, tracing, warps) take an explicit
  `tolerance` in user units: the largest allowed distance from the exact
  geometry.
- Operations that resolve ambiguity report it (`report` option): snapping
  distances, ambiguous sides, pieces that could not be closed.
- Rounding happens only when writing (`toString({ precision })`).

## Boolean engine in one paragraph

`arrange(operands)` splits every curve at every intersection (including
self-intersections and the ends of coincident stretches), merges end points
into shared vertices, keeps coincident pieces once, and records for each
piece the set of operands covering its left and right side (a `bigint` bit
set, so any number of operands), from exact winding numbers and each
operand's fill rule. An operation is a predicate on those sets: keep the
pieces whose sides differ, orient them with the kept side on the left, link
them (sharpest left turn at each vertex) and merge pieces of the same
original curve back together. `divide`, `trim`, `merge`, `crop`, `outline`
and `regions` reuse the arrangement; `slice` adds blades as cuts that split
outlines but cover nothing.

## What etch deliberately does not do

- Rendering, rasterization and text layout.
- Document structure, styling, selection or history (the app owns them).
- Event handling or DOM access.
