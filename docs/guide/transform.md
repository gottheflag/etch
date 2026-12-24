# Transform

```ts
import { Path, Transform } from "@gottheflag/etch";

const square = Path.parse("M0 0 H100 V100 H0 Z");
Transform.translate(square, 10, 20);                 // exact: curves stay curves
Transform.rotate(square, 45, { x: 50, y: 50 });      // about a point
Transform.scale(square, 2);
Transform.apply(square, Transform.parse("translate(10 20) rotate(90 5 5) scale(2)"));

const m = Transform.compose(Transform.translation(50, 50), Transform.rotation(90));
Transform.format(m);     // "matrix(0 1 -1 0 50 50)"
Transform.decompose(m);  // { translateX, translateY, rotation, scaleX, scaleY, skewX }
```

Matrices: `identity`, `multiply`, `compose`, `invert`, `translation`,
`rotation`, `scaling`, `skewing`, `reflection`, `aboutOrigin`, `applyToPoint`,
`decompose`, `fromParts`, `parse`, `format`. Paths: `apply`, `translate`,
`rotate`, `scale`, `skew`, `reflect`, `warp`.

`Transform.warp(path, p => …)` applies any point mapping (envelopes, bends,
waves) and keeps the result in curves: each curve is mapped as a cubic and
split only where it strays from the exact image by more than `tolerance`.

```ts
Transform.warp(path, p => ({ x: p.x, y: p.y + 10 * Math.sin(p.x / 20) }), { tolerance: 0.05 });
```

The deformations are built on it (the frame is the path's bounding box
unless `bounds` is given):

```ts
Transform.perspective(path, [ topLeft, topRight, bottomRight, bottomLeft ]); // lines stay lines
Transform.envelope(path, { top, right, bottom, left });  // four cubic edges (Coons patch)
Transform.meshWarp(path, grid);                          // grid of points, bicubic in between
Transform.freeFormDeform(path, lattice);                 // Bernstein lattice
Transform.bend(text, spine, { stretch: true });          // along a path
Transform.twist(path, 90);
Transform.taper(path, { start: 1, end: 0.2 });
Transform.inflate(path, 0.5);                            // negative deflates
Transform.wave(path, { amplitude: 6, wavelength: 40 });
Transform.ripple(path, { amplitude: 3, wavelength: 20 });
Transform.polar(row);                                    // a row wrapped into a ring; fromPolar undoes it

const m = Transform.morph(square, star);  // contours, points and holes matched
m(0.5);                                   // the in-between shape
Transform.blend(square, star, 5);         // 5 steps, ends excluded
```

`Transform.latticeGrid(box, rows, columns)` gives the evenly spaced grid
to start a mesh or lattice from.
