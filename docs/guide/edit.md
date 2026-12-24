# Edit

```ts
import { Edit, Path } from "@gottheflag/etch";

const square = Path.parse("M0 0 H100 V100 H0 Z");
Edit.insertAnchor(square, { contour: 0, curve: 0, t: 0.5 });  // add an anchor, same shape
Edit.cut(square, [ { contour: 0, curve: 0, t: 0.5 } ]);       // scissors: open the contour there
Edit.convertAnchor(square, 0, 1, "smooth");                   // also "symmetric", "corner"
Edit.removeAnchor(square, 0, 1);                              // delete an anchor, refitting its curves
Edit.reverse(square);
Edit.close(Path.parse("M0 0 L10 10"));
Edit.offset(square, 10, { join: "round" });                   // grow (negative shrinks); exact for lines and arcs
Edit.roundCorners(square, 8);                                 // or (contour, anchor) => radius

const samples = Edit.flatten("M0 0C30 80 70 -80 100 0", 0.05)[ 0 ].points; // e.g. pointer samples
Edit.fit(samples, { tolerance: 1 });                          // pencil tool
Edit.fit(samples, { tolerance: 0.5, smoothing: 0.5 });        // jittery input (mouse, pen): filtered first
Edit.simplify(Path.parse("M0 0 L10 0.1 L20 0 L30 0.1 L40 0"), { tolerance: 0.5 }); // fewer anchors, within tolerance
Edit.clean(Path.parse("M0 0H5H10V10"));                       // lossless: "M0 0L10 0L10 10"
```

`Edit.offset` is an exact Minkowski construction for lines and circular
arcs (a circle grows into a circle, round corners are true arcs, a rounded
rectangle stays one) and within `tolerance` for other curves; insets that
split a shape, make parts vanish or close holes come out right.

`Edit.fit` keeps intended corners (sharp turns, measured over a few
tolerances so sampling jitter does not count) and the vertices of straight
runs, so a polyline stays a polyline; straight runs become exact line
segments. `smoothing` (0–1) filters noise without shrinking the curve; use it
for mouse, pen and touch input.

**Curve editing.**

```ts
Edit.autoSmooth(path);                                   // handles set for a smooth path through the anchors
Edit.removeAnchors(path, [ [ 0, 3 ] ], { tolerance: 0.5 }); // { path, removed, kept, deviation }
Edit.reconstruct(fragments);                             // chain pieces whose ends meet, close loops
Edit.joinSmooth(a, b, { continuity: "g2" });             // bridge with G0/G1/G2 continuity
Edit.extend(path, 20, { mode: "curve" });                // continue the end curve (an arc stays an arc)
Edit.trimAt(path, cutters, pointer);                     // remove the piece between intersections under the pointer
Edit.subdivide(path, { maxAngle: 20 });                  // exact splits by flatness, turn, length
Edit.resample(path, { spacing: 5 });                     // evenly spaced samples (or { tolerance } adaptive)
Edit.fair(path, { tolerance: 0.5 });                     // even out curvature within the tolerance
Edit.corners(shape, { kind: "chamfer", size: [ 12, 6 ] }); // "round" | "chamfer" | "inverted"
```

**Path quality.**

```ts
const imported = Path.parse("M-10 0C-10 -5.523 -5.523 -10 0 -10C5.523 -10 10 -5.523 10 0C10 5.523 5.523 10 0 10C-5.523 10 -10 5.523 -10 0Z");
const contour = imported, path = imported, a = imported, b = Path.parse("M0 0H10V10H0Z");
Edit.recognizeArcs(imported, { tolerance: 0.01 }); // cubic circles/ellipses → exact arcs (A commands)
Geometry.recognize(contour);                       // { kind: "rect" | "ellipse" | "polygon", … } or null
Edit.smooth(path, { continuity: "g2", tolerance: 0.1 }); // G1/G2 joints; corners, lines and arcs kept
Geometry.continuity(path);                         // per anchor: level 0/1/2, turn angle, curvatures
Edit.fit(samples, { tolerance: 0.5, continuity: "g2" });
Edit.normalize(path);                              // repair + lossless clean; idempotent
Geometry.deviation(a, b).max;                      // how far two outlines are apart (both ways)
```

`Edit.recognizeArcs` recovers the standard cubic approximation of a circle
exactly (an imported circle comes back as `A30 30 …`, not `A30.004 …`) and
fits ellipses through the exact end points and end tangents of their
approximations. `Edit.simplify` keeps arcs as arcs and corners as corners,
never drops a contour, and checks every refitted run against the original
with `Geometry.deviation`: a run that would stray beyond `tolerance` is kept
unchanged. G2 smoothing cannot remove a curvature sign change at a joint (an
inflection there); such joints stay G1.

`Edit.clean` only removes structure that does not change the geometry:
zero-length curves, empty contours, cubics that are really straight lines,
collinear lines and cubics that are two halves of one cubic (the inverse of
`insertAnchor`). `Edit.simplify` is the lossy counterpart that refits within
a tolerance. Neither is ever applied implicitly to Pathfinder results.
