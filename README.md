# Etch

**The geometry kernel for vector design tools.** Etch parses SVG, and does
the math an Illustrator-class editor is built on: outline stroke,
Pathfinder booleans, offsets, warps, effects, tracing and everything in between —
on exact curves, in pure TypeScript, with zero dependencies.

```ts
import { Path, Pathfinder, Shape, Stroke } from "@gottheflag/etch";

const badge = Pathfinder.subtract(
	Shape.rect({ x: 0, y: 0, width: 100, height: 60, radius: 12 }),
	Shape.ellipse(100, 30, 40, 20)
);

badge.toString({ precision: 2 });
// "M12 0L88 0A12 12 0 0 1 99.83 10A40 20 0 0 0 99.83 50A12 12 0 0 1 88 60…Z"
// the rounded corners and the bite are true arcs

const arch = Stroke.outline(Path.parse("M10 50 C10 10 90 10 90 50"), {
	width: 8,
	cap: "round",
	clean: true
}); // the stroke as one filled outline
```

## Why etch

- **Curves stay curves.** Booleans, slices and transforms split curves at
  exact intersections instead of flattening them; circles and arcs come
  back as true `A` arcs.
- **Accuracy you can measure.** Every approximation has an explicit
  tolerance, checked against exact geometry, millions of fuzz points and
  real renderers (Chromium, librsvg).
- **Robust on real input.** Coincident edges, tangencies, self-crossings,
  shapes far from the origin, malformed SVG: handled and reported, never
  silently wrong.
- **Runs anywhere.** No DOM, no canvas: the main thread, workers, servers
  and tests run the same code. ESM and CommonJS, fully typed, tree-shakeable.

## What's inside

| Namespace | Highlights |
| :-- | :-- |
| `SVG`, `Path` | Tolerant SVG parser and serializer, every path command, shapes to paths |
| [`Stroke`](./docs/guide/stroke.md) | Outline Stroke with joins, caps, dashes; variable width, alignment, brushes, patterns |
| [`Pathfinder`](./docs/guide/pathfinder.md) | Unite, intersect, subtract, exclude, divide, trim, merge, crop, knife, split grid, Shape Builder |
| [`Geometry`](./docs/guide/geometry.md) | Bounds, area, length, hit testing, intersections, hulls, Delaunay, Voronoi, medial axis |
| [`Transform`](./docs/guide/transform.md) | Matrices, perspective, envelope and mesh warps, bend, twist, waves, morphing |
| [`Edit`](./docs/guide/edit.md) | Anchors, scissors, simplify, pencil fitting, Offset Path, Round Corners, curve editing |
| [`Effect`](./docs/guide/effect.md) | Split radial, rings, stripes, shatter, low poly; zig zag, roughen, pucker & bloat, scallop; hatch, contour, spiral and stipple fills; long shadow, extrude, multi outline; radial, grid, mirror repeat, scatter |
| [`Trace`](./docs/guide/trace.md) | Bitmap, colour and centre-line tracing, silhouettes, shape detection, sketch cleanup |
| [`Shape`, `Layout`](./docs/guide/shape-layout.md) | Shape generators, align, distribute, smart-guide snapping |

Every namespace takes any path input and returns `Path` objects; the plain
building blocks behind them are available from subpaths such as
`@gottheflag/etch/geometry` ([low-level API](./docs/guide/low-level.md)).

## Install

```sh
pnpm add @gottheflag/etch
```

Start with the [getting started guide](./docs/guide/getting-started.md),
browse the [documentation](./docs/README.md), or read how the pieces fit
in [architecture](./docs/architecture.md).

## License

[Apache-2.0](./LICENSE) © Got The Flag (GTF)
