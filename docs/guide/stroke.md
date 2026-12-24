# Outline Stroke

```ts
import { Path, Stroke } from "@gottheflag/etch";

const outline = Stroke.outline(Path.parse("M10 10 L90 10 L90 90"), {
	width: 8,          // stroke-width, default 1
	join: "round",     // "miter" (default) | "round" | "bevel" | "miter-clip"
	cap: "round",      // "butt" (default) | "round" | "square"
	miterLimit: 4,     // default 4, SVG semantics
	dashArray: [ 12, 4 ],
	dashOffset: 0,
	tolerance: 0.01,   // max deviation in user units, default width / 200
	clean: true        // merge overlaps into clean contours (default false)
});

outline.toString(); // "M… L… C… Z…" — fill it with fill-rule="nonzero"
```

For SVG elements, `Stroke.fromElement` reads the stroke presentation
attributes (`stroke-width`, `stroke-linejoin`, `stroke-linecap`,
`stroke-miterlimit`, `stroke-dasharray`, `stroke-dashoffset`, also inside
`style`) and converts shapes for you. It takes a tree node or an element
wrapper and returns `null` when the element has no stroke.
`Stroke.options(attributes)` returns the options it would use.

```ts
const svg = SVG.parse(`<svg><circle cx="12" cy="12" r="9" stroke="#000" stroke-width="2"/></svg>`);
const ring = Stroke.fromElement(svg.find(node => node.type === "element" && node.name === "circle")!);
// a Path with an outer and an inner contour
```

## How it works and how accurate it is

- Every segment is split at inflections, cusps and the points where its
  radius of curvature equals half the stroke width. Offset curves are then
  fitted with cubics; each candidate is measured against the exact offset at
  several points (both directions) and subdivided until it is within
  `tolerance`. Output stays in lines and cubics — nothing is flattened to
  polylines.
- Where a curve is tighter than half the stroke width, the inner offset
  would fold back on itself. Etch fills that area with extra, consistently
  oriented contours instead of emitting a self-intersecting offset, so the
  result is exact under the nonzero fill rule.
- Cusps inside a curve are always rounded (every point within half the width
  of the cusp belongs to the stroke), regardless of the join setting.
- Zero-length subpaths draw a dot (round cap) or a square (square cap), as
  browsers do. Dashes follow the SVG rules (odd lists repeat, invalid lists
  mean solid, dashing restarts on every subpath).

Accuracy is verified two ways (see `tests/`):

1. **Exact geometry, no renderer.** With round joins and caps, the stroke is
   exactly the set of points within `width / 2` of the path. The test suite
   checks the outline's nonzero fill against that set on a dense grid, for
   hand-picked hard cases (cusps, loops, tight curves, a circle smaller than
   the stroke) and for random paths. Butt caps are checked against the union
   of the path's normals.
2. **Against Chromium (Skia).** `tests/visual/compare.ts` renders the
   original stroke and the filled outline and diffs the pixels. Across 63
   cases covering all joins, caps, dashes, arcs, shapes, tiny and huge
   coordinates, the largest difference beyond anti-aliasing is 0.056 % of
   the stroke area (mean 0.001 %).

The outline is meant to be filled with `fill-rule="nonzero"`. Its contours
can overlap (for example where a path crosses itself, or around inner
corners); overlaps always have the same orientation and never cancel out.
Pass `clean: true` to merge them into non-overlapping contours, like
Illustrator's result:

```ts
const clean = Stroke.outline("M10 10 L90 90 M90 10 L10 90", { width: 10, clean: true });
clean.contours.length; // 1 (the raw outline has 2 overlapping contours)
```

Clean outlines (without dashes) are built differently: as the union of
exact pieces — a band per curve (split where it could fold over itself), a
piece per join and per cap — resolved by the Pathfinder. Lines and circular
arcs come out exact (a stroked circle is two true circles), and a fuzz test
checks that every boundary point is at `width / 2` from the path. It is
several times slower than the raw outline.

## Variable width, alignment, brushes and patterns

```ts
// Width points (smooth, never overshooting), tapers, asymmetric sides.
Stroke.variable(path, { width: [ { at: 0, width: 0 }, { at: 0.5, width: 12 }, { at: 1, width: 2 } ], startCap: "round" });
Stroke.variable(path, { width: [ { at: 0, width: 8, left: 6, right: 2 } ] });
Stroke.variable(path, { width: 4, endCap: { shape: "M0 -1L1.5 0L0 1Z" } }); // arrowhead cap

// Pen pressure → width profile; blend two profiles.
Stroke.variable(path, { width: Stroke.pressureProfile(samples, { minWidth: 1, maxWidth: 12 }) });
Stroke.variable(path, { width: Stroke.morphProfile(thin, thick, 0.3) });

Stroke.aligned(shape, { width: 4, align: "inside" });  // "center" | "inside" | "outside" | "left" | "right"
Stroke.nonScaling(path, viewMatrix, { width: 1 });     // vector-effect: non-scaling-stroke
Stroke.brush(path, brushShape, { width: 10 });         // art brush: the shape bent along the path
Stroke.pattern(path, tile, { gap: 4, fit: "space", bend: true }); // pattern brush
```

"Left" and "right" always mean as seen on screen (y down) when travelling
along the path. Inside and outside apply to closed subpaths; open subpaths
are stroked centred, as SVG 2 `stroke-alignment` specifies. Every result
is a clean filled outline.

Where Skia itself deviates from the exact stroke, Etch follows the geometry:
a closed curve whose radius is smaller than half the stroke width (Skia
leaves a hole, Etch and Illustrator draw a solid disc), and some butt caps,
joins and dash lengths on very tight curves.
