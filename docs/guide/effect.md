# Effect

`Effect` turns a shape into something new: pieces to colour, a new
outline, lines and dots to stroke, shadows and depth, or copies. Every
effect is deterministic (the random ones take a `seed`), exact where the
geometry allows it (curves and arcs are kept), and returns data an editor
can keep live: pieces carry their index and placement, copies carry their
matrix.

```ts
import { Effect, Shape } from "@gottheflag/etch";

const badge = Shape.circle(60, 60, 50);

Effect.splitRadial(badge, { count: 8, gap: 3 });          // pie slices
Effect.scallop(badge, { count: 16, depth: 0.6 });          // badge edge
Effect.hatch(badge, { spacing: 4, angle: 30 });            // engraving lines
Effect.longShadow(badge, { length: 120 });                 // flat shadow
Effect.repeatRadial(petal, { count: 12, center: { x: 60, y: 60 } });
```

## Split

Cut a shape into pieces. Pieces are exact parts of the shape (curves and
holes kept) and, without a gap, fill it with no overlap: neighbouring
pieces share their edges. With a gap, the space between pieces has a
constant width. Pieces the shape does not reach are left out.

| Effect | Pieces | Metadata |
| :-- | :-- | :-- |
| `splitRadial` | Slices around a centre | `startAngle`, `endAngle` |
| `splitRings` | Concentric circles, or bands following the outline (`mode: "contour"`) | `from`, `to` (distance) |
| `splitStripes` | Parallel stripes at any angle, by `count` or fixed `width` | `from`, `to` (across) |
| `shatter` | Voronoi shards around seeded sites (relaxed to even sizes), or your own `sites` | `site` |
| `lowPoly` | Delaunay triangles following the outline | `triangle` (unclipped, for shading) |

```ts
const shards = Effect.shatter(shape, { count: 24, gap: 2, seed: 7 });
shards.forEach(s => draw(s.path, palette[ s.index % palette.length ]));

const facets = Effect.lowPoly(shape, { count: 80 });
facets.forEach(f => draw(f.path, sampleImageAt(centroid(f.triangle))));
```

All pieces come from one Pathfinder arrangement of the shape and every
cell, so thousands of pieces cost about as much as a few (`Pathfinder.splitGrid`
uses the same engine).

## Distort

Change the outline itself. These work on open paths too.

- `zigZag`: ridges on alternating sides, `ridges` per segment; corners stay
  points of the pattern. `points: "smooth"` makes waves.
- `roughen`: a hand-made edge, `detail` points per 100 units moved up to
  `size`. Seeded.
- `puckerBloat`: anchors stay, handles move towards (`amount < 0`) or away
  from (`amount > 0`) a centre: stars and flowers from polygons.
- `scallop`: a row of exact circular arcs between evenly spaced points,
  corners included. `depth` flattens them, `direction: "in"` turns them
  inwards; arcs that would cross at a sharp corner stop where they meet.

## Fill

Generate lines or points inside a shape, clipped exactly to it, for
engraving looks, illustration and pen plotters. Lines are open paths to be
stroked.

- `hatch`: parallel lines on a fixed grid (shapes hatched alike line up);
  every other line runs backwards for plotters (`alternate`).
- `crossHatch`: hatching in several directions (`[ 45, -45 ]` by default).
- `contourFill`: rings following the outline inwards, `spacing` apart.
- `spiralFill`: an Archimedean spiral, `spacing` between turns.
- `stipple`: Poisson-disk points (no two closer than `spacing`), thinned by
  a `density` function for shading. Draw them with `dots(points, radius)`.

```ts
const points = Effect.stipple(shape, { spacing: 2, density: p => 1 - brightness(p) });
const ink = Effect.dots(points, 0.6);
```

## Stylize

- `longShadow`: the exact area a shape sweeps in one direction (its
  Minkowski sum with a segment), without the shape itself unless
  `withShape`.
- `extrude`: a 3D look in oblique projection: `front`, `back`, the whole
  `body` behind the front, and the side walls in painting order, each to be
  shaded on its own.
- `multiOutline`: rings around a shape, or inside it (`side: "inside"`, an
  inline), each `width` wide with `gap` between them.

```ts
const solid = Effect.extrude(letter, { depth: 14, angle: 60 })!;
solid.sides.forEach((side, i) => draw(side, shade(i / solid.sides.length)));
draw(solid.front, "#e85");
```

## Repeat

Copies of a shape, each with its `matrix` (so an editor can keep them as
live instances of the original) and the transformed `path`.

- `repeatRadial`: around a circle, each turned to face the centre; by
  default the first copy stays where the shape is.
- `repeatGrid`: rows and columns spaced by the shape's size plus `gap`,
  with `shift` for brick and staggered layouts.
- `repeatMirror`: the shape and its mirror image (vertical axis along the
  right edge by default).
- `scatter`: along a path (even steps plus `jitter`, optionally `align`ed
  with it) or inside a shape (random, or Poisson-spaced with `spacing`),
  with seeded `scale` and `rotation` ranges.

## Performance

Split, distort, fill and repeat effects run in milliseconds on ordinary
shapes and stay under a second on icons with about 900 curves. Effects
built on Offset Path (`splitRings` with `mode: "contour"`, `contourFill`,
`multiOutline`) and on sweeps (`longShadow`, `extrude`) take a few seconds
on shapes that complex; round joins are the fast path for offsets, since
each ring is taken from the previous one.

## Low level

The same effects on plain data (`CurvePath` in and out) come from
`@gottheflag/etch/effects`, with the piece types generic over the path
type (`RadialPiece<P>`, `RepeatCopy<P>`, …).

```ts
import { hatch, shatter } from "@gottheflag/etch/effect";
```
