# Trace

Raster images and hand drawings to paths. Images are raw pixels —
`{ width, height, data }` like `ImageData`, or gray / RGB buffers with
`channels: 1 | 3` — so tracing runs anywhere, not only in browsers.
Coordinates are pixels.

```ts
import { Trace } from "@gottheflag/etch";

Trace.bitmap(image);                          // dark on light → filled outlines
Trace.bitmap(image, { threshold: "otsu" });   // level chosen from the image
Trace.bitmap(image, { source: "alpha" });     // or a colour: { source: { color: [ 214, 40, 57 ] } }
Trace.bitmap(image, { shapes: true });        // circles, rectangles, polygons come back exact
Trace.colors(image, { colors: 6 });           // [ { color: "#d6293a", path, pixels }, … ] in paint order
Trace.silhouette(photo);                      // subject against transparency or the border colour
Trace.shapes(image);                          // [ { primitive: { kind: "ellipse", center, rx, ry, rotation }, path, hole } ]
Trace.centerlines(scan);                      // { path, widths, width }: centre lines of strokes
Trace.sketch(pointerStrokes);                 // [ { kind: "line" | "ellipse" | "rect" | "polygon" | "curve", path } ]
```

Outlines are iso-contours with sub-pixel crossings (anti-aliased input
gives sub-pixel accurate edges), cleaned before fitting: speckles and
pinholes below `minArea` are dropped, corners are found a few pixels
around each point and rebuilt as the intersection of the straight sides
(a pixel-aligned square comes back as exactly four lines), straight runs
become single lines and curved runs a few cubics within `tolerance`.
`Trace.colors` stacks its layers (each also covers the colours above it)
so no hairline gaps open between colours; `mode: "separate"` gives exact
per-colour regions instead. Centre lines come from a topology-preserving
thinning (it keeps even-width and diagonal strokes, which parallel
thinning erodes), centred between the stroke's edges, with junctions
shared exactly; free ends stop half a stroke width short of the tip, so
stroking the result with round caps at `width` covers the ink again.
