# Low-level API

Every module's building blocks are exported from its own subpath, for code
that needs more control (custom tools, other data models, the smallest
possible bundle). They work on plain data — strings, segments, contours and
`CurvePath`s — and return the same.

```ts
import { tokenizePath, expandSegments, serializePath, segmentsToAST } from "@gottheflag/etch/path";
import { toCurvePath, toPathData, splitCurve, WindingIndex } from "@gottheflag/etch/geometry";
import { arrange } from "@gottheflag/etch/pathfinder";

const segments = expandSegments(tokenizePath("M0 0 10 10 20 0 Z"));
serializePath(segmentsToAST(segments)); // "M0 0L10 10L20 0Z"
```

| Import | Contents |
| :-- | :-- |
| `@gottheflag/etch` | High-level API: `SVG`, `Path`, the namespaces, element wrappers, core types. |
| `@gottheflag/etch/svg` | `parseTree`, `serializeTree`, `find`, `findAll`, `walk`, `linkParents`, node guards, attribute and viewBox parsers, `convertShape`, element wrappers, `Extractor`. |
| `@gottheflag/etch/path` | `Path`, `tokenizePath`, `expandSegments`, `segmentsToContours`, `arcToCubics`, path AST (`segmentsToAST`, `Builder`), `serializePath`, character helpers. |
| `@gottheflag/etch/geometry` | `CurvePath` model and conversions (`toCurvePath`, `toPathData`, `toSegments`, `toContours`), per-curve math, measurement, hit testing, `WindingIndex`, intersections. |
| `@gottheflag/etch/stroke` | `outlineStroke`, `outlineElement`, `strokeOptionsFromAttributes`. |
| `@gottheflag/etch/pathfinder` | Boolean operations on `CurvePath`s and the planar `arrange`ment (for tools such as Shape Builder). |
| `@gottheflag/etch/transform` | Matrices, SVG `transform` parsing and formatting, `transformPath`. |
| `@gottheflag/etch/edit` | `splitAt`, `cutAt`, `joinContours`, anchor editing, `simplify`, `fitCurve`, `offsetPath`, `roundCorners`, `flatten`. |
| `@gottheflag/etch/shapes` | `rectPath`, `ellipsePath`, `polygonPath`, `starPath`, `spiralPath`, `linePath`, `arcPath`. |
| `@gottheflag/etch/layout` | `alignBoxes`, `distributeBoxes`, `snapTargets`, `snapPoint`, `snapToGrid`, `snapAngle`. |
| `@gottheflag/etch/trace` | `traceBitmap`, `traceColors`, `silhouette`, `detectShapes`, `traceCenterlines`, `cleanSketch`, and their parts: `inkField`, `otsu`, `quantize`, `isoContours`, `fitLoop`, `thin`, `distanceTransform`, primitive fitting. |
| `@gottheflag/etch/xml` | `tokenizeXML`, `decodeXML`, escaping and sanitizing helpers. |
| `@gottheflag/etch/math` | `round`, `num`, vector helpers, `cubicAt`, `quadAt`, `splitCubic`, exact predicates `orient2d`, `crossSign`, `incircle`. |
| `@gottheflag/etch/types` | `Segment`, `Contour`, `Point`, `Vector`, `ViewBox`, `ExtractResult`, `Warning`, … |

## Tree-shaking

Namespaces you don't use are dropped from your bundle: using `Geometry`
never pulls in `Stroke`, `Pathfinder` or `Edit`. Within a namespace you do
use, bundlers differ: esbuild keeps every function of a namespace imported
from the root, while Rollup and webpack can drop unused ones. For the
smallest bundle with esbuild, import the functions you need from the
subpaths. `pnpm test:treeshake` checks this.
