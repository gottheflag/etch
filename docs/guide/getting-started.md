# Getting started

```sh
pnpm add @gottheflag/etch
# or: npm install @gottheflag/etch
```

The root entry is the high-level API:

```ts
import { SVG, Path, Stroke, Geometry, Pathfinder, Transform, Edit, Shape, Layout } from "@gottheflag/etch";
```

- `SVG`: an SVG document — its tree, and the geometry it draws.
- `Path`: path data, with every representation (segments, contours, curves,
  AST, string) one property away.
- `Stroke`, `Geometry`, `Pathfinder`, `Transform`, `Edit`, `Shape`, `Layout`:
  operations grouped by what they do. They take any path input (a `Path`,
  path data, segments, contours or curves) and return `Path`s, so results
  flow from one module into the next.

The building blocks behind them stay available from subpaths
(see [Low-level API](./low-level.md)).

## SVG documents

```ts
import { SVG } from "@gottheflag/etch";

const svg = SVG.parse(`
	<svg viewBox="0 0 24 24">
		<rect x="2" y="2" width="20" height="10"/>
		<path d="M4 18 h16"/>
	</svg>
`);

svg.find(node => node.type === "element" && node.name === "path"); // first <path> node
svg.walk(node => (node.type === "element" && node.name === "defs" ? "skip" : "continue"));
String(svg); // serialized document

const result = svg.extract({ precision: 2 });
result.viewBox;   // { x: 0, y: 0, width: 24, height: 24 }
result.commands;  // path segments of every drawable element
result.contours;  // [{ points: [{ x, y, onCurve, on }, …], closed }, …]
result.warnings;  // non-fatal issues, e.g. { code: "NO_PATHS" }
```

For geometry alone, `SVG.extract(source, { precision })` skips building the
tree. Points with `onCurve: false` are Bézier control points: one between two
on-curve points is a quadratic, two are a cubic. Arcs are converted to cubics.
The parser never throws on malformed markup; problems are collected in
`svg.tree.diagnostics` and `result.warnings`.

Shape elements in a tree have object wrappers: `PathElement`, `RectElement`,
`CircleElement`, `EllipseElement`, `LineElement`, `PolygonElement`,
`PolylineElement`. `RectElement.from(node)?.toPath()` gives the shape's path
data as a `Path`; `toPathElement()` gives an equivalent `<path>` element.

## Paths

```ts
import { Path } from "@gottheflag/etch";

const path = Path.parse("M0 0 10 10 20 0 Z");

path.segments;   // [{ command: "M", values: [0, 0] }, { command: "L", values: [10, 10] }, …]
path.contours;   // on/off-curve points: [{ points: [...], closed: true }]
path.toCurves(); // cubic curves (CurvePath), the model the operations work on
path.toAST();    // typed nodes: [{ type: "move", x: 0, y: 0 }, …]
path.toString(); // "M0 0L10 10L20 0Z" (commands kept as written; { precision } rounds)
path.warnings;   // parse problems, never thrown
```

A `Path` is immutable and computes each representation once, on first use.
Passing the same `Path` to several operations parses it once. `Path.from()`
accepts path data, segments, contours or curves (arrays are copied).

**Arcs stay arcs.** SVG `A` commands, circles, ellipses, rounded corners and
the arc shapes are kept as exact elliptical arcs (`curve.arc`, quarter-turn
pieces) next to their cubic approximation. Evaluation, splitting,
intersections, Pathfinder, area, length, bounds and affine transforms
(including skew and mirroring) use the exact arc, and output is written back
as `A` commands (`toString()`; `toPathData(path, { arcs: false })` writes
cubics instead):

```ts
Pathfinder.subtract(Shape.rect({ x: 0, y: 0, width: 100, height: 60 }), Shape.ellipse(100, 30, 40, 20)).toString();
// "M0 0L100 0L100 10A40 20 0 0 0 100 50L100 60L0 60Z" — exact vertices, area 6000 − 400π
```

Editing a handle of an arc (`Edit.convertAnchor`, `Edit.removeAnchor`) turns
that curve into a free cubic. The stroker and `Edit.offset` work on the cubic
form (their results are approximations within their tolerance anyway).
