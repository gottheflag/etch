# Pathfinder

Boolean operations on filled paths. Operands are any path input, optionally
with their own fill rule (`{ path, fillRule }`), in paint order (the last one
is on top). Curves stay curves: inputs are split at exact intersections,
never flattened. Results never overlap themselves, so they fill identically
under `nonzero` and `evenodd`.

```ts
import { Pathfinder } from "@gottheflag/etch";

const a = "M0 0H10V10H0Z", b = "M5 5H15V15H5Z";
Pathfinder.unite([ a, b ]).toString();     // "M0 0L10 0L10 5L15 5L15 15L5 15L5 10L0 10Z"
Pathfinder.intersect([ a, b ]).toString(); // "M10 5L10 10L5 10L5 5Z"
Pathfinder.subtract(a, b);                 // a minus b (b may be a list of clips)
Pathfinder.exclude([ a, b ]);              // XOR

// Per-operand fill rules, and cleaning up a self-crossing shape:
Pathfinder.unite([ { path: a, fillRule: "evenodd" }, b ]);
Pathfinder.removeOverlaps("M50 0L79.4 90.5L2.4 34.5H97.6L20.6 90.5Z"); // pentagram → one star outline

// Divide reports which operands cover each region.
Pathfinder.divide([ a, b ]).map(face => face.operands); // [ [0], [0, 1], [1] ]

// Knife: zero-width cuts, neighbouring pieces share the exact same edge.
const shape = "M0 0H100V100H0Z";
const [ left, right ] = Pathfinder.slice(shape, "M50 -10V110");
Pathfinder.slice(shape, [ "M50 -10V110", "M-10 50C30 20 70 80 110 50" ]); // 4 pieces: several blades at once

// Split into a grid of real cells (curves and holes kept, empty cells left out).
Pathfinder.splitGrid(shape, { rows: 3, columns: 4, gap: { x: 8, y: 4 } }); // [ { row, column, path }, … ]
```

| Function | Pathfinder | Result |
| :-- | :-- | :-- |
| `unite(ops)` | Unite | union |
| `intersect(ops)` | Intersect | common area |
| `subtract(subject, clips)` / `minusFront(ops)` / `minusBack(ops)` | Minus Front / Minus Back | difference |
| `exclude(ops)` | Exclude | areas covered an odd number of times |
| `divide(ops)` | Divide | every region, with the operands covering it |
| `trim(ops)` | Trim | each operand minus what is above it |
| `merge(ops, { groups })` | Merge | trim, then unite operands with the same group key (e.g. fill) |
| `crop(ops)` | Crop | each operand clipped to the top one |
| `outline(ops)` | Outline | every outline piece, split at intersections, with the operands on each side |
| `removeOverlaps(path, { fillRule })` | (Unite on one shape) | clean contours of a self-crossing or overlapping shape |
| `slice(shape, blades)` | Knife | the pieces a shape falls into when cut along the blades |
| `splitGrid(shape, { rows, columns, gap })` | Split Into Grid | the parts of the shape in each grid cell |

There is no limit on the number of operands.

**Regions and Shape Builder.** `Pathfinder.regions(shapes)` builds the
region graph: every face the outlines bound (also where a shape overlaps
itself), with the operands covering it, its area, edges and neighbours;
every edge with the faces on both sides and the input curve it lies on.

```ts
const r = Pathfinder.regions([ "M0 0H10V10H0Z", "M5 5H15V15H5Z" ]);
const face = r.faceAt({ x: 7, y: 7 });           // hover
r.merge([ 0, 1 ]);                               // the outline of several faces as one shape
r.build({ merge: [ [ 0, 1 ] ], remove: [ 2 ] }); // Shape Builder: merged groups + every other face
```

**Provenance.** Single-result operations and `slice` accept `provenance`,
called with the input operand, contour, curve and parameter range of every
result curve. **Boundaries.** `Pathfinder.boundaries(path)` returns the
filled regions of any path (any fill rule, any crossings), each with its
outer boundary and holes; `Geometry.nesting(path)` classifies the contours
of a path without crossings (outer, hole, or neither) and their nesting.

Every operation accepts `report`, called with precision diagnostics: the
tolerance used, the largest distance a curve end moved to meet a vertex,
pieces whose inside/outside was ambiguous and pieces that could not be closed
into contours. `report.exact` is `false` whenever the result involved such a
decision, so a partial result never goes unnoticed:

```ts
Pathfinder.unite(shapes, { report: r => { if (!r.exact) console.warn(r); } });
```

**Slice** cuts have zero width: no material is removed, the pieces add up to
the original area and neighbouring pieces share bit-identical edges. Blades
can be open or closed, cross each other or themselves and pass through holes;
everything is cut in one pass, so several blades give the same pieces as
cutting one after another. Parts of a blade that end inside the shape
without reaching another edge (a stray stroke end) are ignored, never turned
into slivers. For freehand knives, fit the pointer samples first:
`Pathfinder.slice(shape, Edit.fit(samples, { tolerance: 0.5, smoothing: 0.5 }))`.

**Split Grid** intersects the filled shape with each cell rectangle, by
default over the shape's bounds (`bounds` sets another area). Without a gap,
cells share their edges exactly.

How it works: all curves are split at every intersection (including
self-intersections and coincident stretches), end points are merged into
shared vertices, duplicate shared outlines are kept once, and each piece
records which operands cover its left and right side (exact winding numbers,
each operand with its own fill rule). An operation keeps the pieces whose two
sides differ, orients them with the result on the left, links them into
contours and merges pieces of the same original curve back together.

How much shapes overlap, and which ones collide:

```ts
Pathfinder.overlap(a, b);
// { areaA, areaB, intersection, union, ofA, ofB, iou }: every ratio names its denominator
Pathfinder.collisions([ a, b, c ]);
// [ { a: 0, b: 1, kind: "overlap" | "touch" | "contain", area } ]
```

Coordinates are normalized internally (operands are moved next to the
origin before any computation, results moved back), so a shape at
`x = 1e8` or scaled by `1e-6` gives the same result as at the origin.

Accuracy is checked two ways: a fuzz suite compares results with the
operands' own winding numbers at 4.5 million points (random curves, blobs,
stars, self-crossing shapes, grid-snapped rectangles and triangles with
coincident edges): 0 mismatches. `tests/visual/pathfinder.ts` renders operands
and results with librsvg and diffs the pixels: 48 cases, no difference
beyond anti-aliasing.
