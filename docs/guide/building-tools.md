# Building tools on etch

Recipes use the high-level API; reach for the subpaths when a tool needs the
underlying data (for example the arrangement behind Shape Builder).

**Shape Builder.** Build `Pathfinder.regions(selection)` once when the tool
activates; `regions.faceAt(pointer)` gives the hovered face. A drag collects
faces; on release `regions.build({ merge: [ dragged ], remove: altClicked })`
returns the new shapes (merged groups, and every other face as its own
shape), each with the topmost operand for its style. Merging links the
edges between selected and unselected faces; no boolean is re-run, so the
shapes share their edges exactly.

**Knife.** The user draws a freehand stroke; fit it with
`Edit.fit(samples, { tolerance, smoothing })` (corners and straight runs are
kept) and cut with `Pathfinder.slice(shape, blade)`: zero-width cuts, pieces
sharing exact edges. For cutting outlines (open paths) instead, use
`Geometry.intersections(path, knife)` with `Edit.cut`.

**Split Into Grid.** `Pathfinder.splitGrid(shape, { rows, columns, gap })`
returns the real cells (curves and holes kept); preview them directly.

**Scissors.** `Geometry.nearest(path, pointer)` gives a location;
`Edit.cut(path, [ location ])` opens the contour there.

**Pen.** Build with the path `Builder` (`@gottheflag/etch/path`) or append
curves to a contour; `Layout.snap` with
`Layout.snapTargets(otherPaths, { intersections: true })` gives smart-guide
snapping; `Layout.snapAngle` handles Shift constraints; `Edit.convertAnchor`
turns clicks into corners and drags into smooth anchors.

**Direct selection.** Hit test anchors and handles against `path.contours`,
segments with `Geometry.hitStroke`, fills with `Geometry.contains`. Moving a
handle edits `p1`/`p2` of `path.toCurves()`; `Edit.convertAnchor` keeps smooth
anchors smooth.

**Transform handles.** `Geometry.bounds` gives the box; build a matrix with
`Transform.scaling` / `Transform.rotation` about the opposite handle or the
centre, preview with `Transform.apply`, and store `Transform.decompose` parts
for an inspector.

**Align panel.** `Layout.align` / `Layout.distribute` on the selection's
`Geometry.bounds`, then `Transform.translate(path, dx, dy)` per object.

**Outline Stroke / Expand.** `Stroke.outline(path, { …styleFromUixCode, clean: true })`
turns a styled stroke into a fill; `Stroke.fromElement(node)` does it from an
element's attributes; `Edit.offset` implements Offset Path.

**Deformation tools.** Every deformation (`Transform.envelope`,
`meshWarp`, `perspective`, `bend`, `wave`, …) is a point mapping given to
`warpPath`: each curve is mapped as a cubic and split only where it strays
more than `tolerance` from the exact image, so results stay curves and
lines stay lines where their image is straight. A live envelope or mesh
handle drag re-runs the mapping on the original path, not on the previous
result, so errors never accumulate.

**Computational geometry.** Point-set algorithms (`delaunay`, `voronoi`,
hulls) take exact orientation and in-circle predicates from `./math`, so
collinear and cocircular input is decided consistently. Path inputs are
flattened to polylines within `tolerance` first, and the result says so
in its documentation (`triangulate`, `medialAxis`, `signedDistanceField`).

**Tracing.** `trace` works on raw pixel buffers, never on a DOM or canvas,
so it runs in workers, servers and tests alike. Every tracer is the same
pipeline — field → iso-contours → clean-up → fit — and the stages are
exported for tools that need one of them (a magic wand selection is
`isoContours` of an `inkField` with a colour source).
