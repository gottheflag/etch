# Changelog

## 0.1.0

First public release.

### API

- High-level entry `@gottheflag/etch`: `SVG`, `Path`, and the namespaces
  `Stroke`, `Pathfinder`, `Geometry`, `Transform`, `Edit`, `Shape`,
  `Layout`, `Effect` and `Trace`, plus element wrappers for parsed SVG
  trees. Every namespace takes any path input and returns immutable `Path`
  objects.
- Low-level subpaths with the plain-data building blocks: `./svg`,
  `./path`, `./geometry`, `./stroke`, `./pathfinder`, `./transform`,
  `./edit`, `./shape`, `./layout`, `./effect`, `./trace`, `./xml`,
  `./math`, `./types`.
- ESM and CommonJS builds, zero dependencies, tree-shakeable namespaces.

### Features

- **SVG and paths**: tolerant SVG/XML parser and serializer, every path
  command, basic shapes to path data, exact elliptical arcs kept as arcs
  through parsing, transforms, booleans and output.
- **Outline Stroke**: joins (including `miter-clip`), caps, miter limit,
  dashes, `clean: true` outlines; variable width with pressure and
  profiles, inside / outside / left / right alignment, custom caps,
  non-scaling strokes, art and pattern brushes.
- **Pathfinder**: unite, intersect, subtract, minus front / back, exclude,
  divide, trim, merge, crop, outline, remove overlaps, knife (`slice`),
  split grid, region graph and Shape Builder, boundaries, provenance,
  overlap ratios and collisions; any number of operands, per-operand fill
  rules, precision reports.
- **Geometry**: the `CurvePath` model, measurement, hit testing,
  classified intersections, validation and repair, arc and shape
  recognition, continuity analysis, deviation between outlines, convex and
  concave hulls, oriented bounding boxes, enclosing circles, Delaunay,
  Voronoi, triangulation with holes, medial axis, signed distance fields,
  closest points, symmetry and similarity.
- **Transform**: matrices and SVG `transform` strings, curve-preserving
  warps, perspective, envelope (Coons patch), mesh and free-form lattices,
  bend along a path, twist, taper, inflate, wave, ripple, polar mappings,
  morphing and blends.
- **Edit**: anchors, scissors, join, reverse, close, flatten, lossless
  clean, smart simplify, pencil fitting with noise filtering, G1 / G2
  smoothing, Offset Path (exact for lines and arcs), Round Corners, auto
  smooth, anchor removal, reconstruction, smooth joins, extend, trim,
  subdivide, resample, fairing and corner shapes.
- **Effect**: split radial, rings (circles or following the outline),
  stripes, shatter and low poly; zig zag, roughen, pucker & bloat and
  scallops; hatch, cross hatch, contour, spiral and stipple fills; long
  shadow, extrude and multiple outlines; radial, grid and mirror repeats
  and scatter. Seeded randomness, exact pieces, transforms on every copy.
- **Trace**: bitmap, multi-colour and centre-line tracing, silhouettes,
  shape detection and hand-drawn sketch cleanup, on raw pixel buffers.
- **Shape and layout**: rectangles with per-corner radii, ellipses,
  polygons, stars, spirals, arcs; align, distribute and snapping.

### Quality

- Stroke outlines checked against exact geometry and pixel-compared with
  Chromium; Pathfinder fuzz-tested against winding numbers at millions of
  points and compared with librsvg; stability tests for repeated
  operations; gzip size budgets per entry point.
