/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Low-level curve geometry used by the stroker.
 *
 * Everything works on plain `{ x, y }` objects and cubic Bézier segments.
 * Lines are stored as cubics with control points on the chord (so all the
 * math is uniform) plus a `line` flag so they can be written back as `L`.
 *
 * @internal
 * @module
 */

export { lineCubic, quadCubic } from "./make.js";
export { at, d1, d2, d3, tangent, curvature } from "./evaluate.js";
export { split, segment, reverse } from "./split.js";
export { extent, hullLength, isPoint } from "./measure.js";
export { quadraticRoots, inflections, speedMinima, bisect } from "./roots.js";
export { arcLength, paramAtLength } from "./length.js";
export { arcPieces, arcCubics } from "./arc.js";
export type { Cubic } from "./types.js";
