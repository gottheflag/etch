# Geometry

```ts
import { Geometry, Path } from "@gottheflag/etch";

const square = Path.parse("M0 0 H100 V100 H0 Z");
Geometry.bounds(square);                         // { x: 0, y: 0, width: 100, height: 100 }
Geometry.area(square);                           // 10000 (signed by orientation, exact)
Geometry.length(square);                         // 400
Geometry.pointAtLength(square, 150);             // ≈ { x: 100, y: 50 }
Geometry.nearest(square, { x: 50, y: -3 });      // { contour: 0, curve: 0, t: 0.5, point: { x: 50, y: 0 }, distance: 3 }
Geometry.contains(square, { x: 50, y: 50 });     // true (fill rule optional)
Geometry.hitStroke(square, { x: 50, y: 1 }, 2);  // true: within 2 units of the outline
Geometry.intersections(square, "M50 -10V110");   // two hits, with locations on both paths
```

`Geometry.validate(path)` lists problems (non-finite points, zero-length and
tiny curves, gaps, invalid arc data, empty and zero-area contours, crossings);
`Edit.repair(path)` fixes what it can without moving anything more than the
tolerance and returns the list of fixes.

Each intersection has a `kind`: `"crossing"`, `"tangent"` (touching without
crossing, including corners touching), `"overlap"` (start or end of a stretch
where the outlines coincide) or `"endpoint"` (an open path ends on the other
outline).

Also: `controlBounds`, `centroid`, `tangentAtLength`, `normalAtLength`,
`locationAtLength`, `lengthAtLocation`, `curveAt`, `winding`.

Computational geometry and shape analysis:

```ts
const points = [ { x: 0, y: 0 }, { x: 100, y: 10 }, { x: 40, y: 80 }, { x: 60, y: 40 } ];
Geometry.convexHull(points);                     // hull vertices (also takes a path)
Geometry.orientedBoundingBox(star);              // smallest rectangle at any angle
Geometry.minimumEnclosingCircle(points);         // { center, radius }
Geometry.delaunay(points);                       // { points, triangles } (exact in-circle tests)
Geometry.voronoi(points, { bounds });            // a cell per point, clipped to bounds
Geometry.triangulate("M0 0H100V100H0Z M30 30V70H70V30Z"); // holes, islands, fill rules
Geometry.medialAxis(shape);                      // skeleton with inscribed radii
Geometry.signedDistanceField(shape, { width: 64, height: 64 }); // negative inside
Geometry.closestPoints(a, b);                    // { distance, a, b }
Geometry.symmetry(star);                         // { axes, rotation: 5, center }
Geometry.similarity(a, b);                       // { similar, congruent, scale, mirrored, transform }
```

Point sets use exact orientation and in-circle predicates, so collinear and
cocircular input (grids, points on a circle) is handled consistently. Path
inputs are flattened within `tolerance` where an algorithm needs polygons
(hulls, triangulation, medial axis, distance fields). `concaveHull` gives
an alpha shape of a point cloud.
