/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * The stroker: converts subpaths into filled outline contours.
 *
 * ## Construction
 *
 * Every segment is split into *pieces* at inflections, cusps, local speed
 * minima and at the points where the radius of curvature equals the half
 * width `d`. On each side of the path (left offset `+d`, right offset `−d`):
 *
 * - **Regular pieces** (radius of curvature ≥ `d` on that side) contribute
 *   their offset curve, fitted with cubics within the tolerance.
 * - **Reversed pieces** (radius < `d` on that side — the offset curve runs
 *   backwards and forms a "swallowtail") are routed along the source curve
 *   instead, and the area between the source curve and the offset is added
 *   as separate *patch* contours split at the evolute. This keeps every
 *   contour consistently oriented, so the nonzero fill is exact.
 * - Corners get the requested join on the outer side and a pivot through
 *   the vertex on the inner side. Open subpaths get caps.
 *
 * Every emitted contour has the same orientation sign as the stroke body,
 * so overlapping parts add up and never cancel under `fill-rule="nonzero"`.
 *
 * @internal
 * @module
 */

export { signedArea } from "./area.js";
export { strokeSubpaths } from "./subpath.js";
