# Shape, align, distribute and snap

```ts
import { Geometry, Layout, Shape } from "@gottheflag/etch";

Shape.rect({ x: 0, y: 0, width: 120, height: 60, radius: [ 12, 12, 0, 0 ] });
Shape.star(50, 50, 40, 16, 5);
Shape.spiral(50, 50, 40, 0.8, 10);
Shape.arc(50, 50, 40, 40, 0, 270, true);  // pie slice
// also: ellipse, circle, polygon, line

const paths = [ "M0 0H10V10H0Z", "M30 5H50V15H30Z", "M70 2H80V32H70Z" ];
const boxes = paths.map(p => Geometry.bounds(p)!);
Layout.align(boxes, "left");                 // offsets per box (to the selection, or pass a key box)
Layout.distribute(boxes, "x", "spacing");    // equal gaps (or pass an exact gap)
const targets = Layout.snapTargets(paths, { intersections: true });
Layout.snap({ x: 48, y: 3 }, targets, { radius: 8, grid: { size: 10 } }); // { point: { x: 50, y: 5 }, kind: "anchor", … }
```
