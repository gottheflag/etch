/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Exact elliptical arcs (see {@link ArcInfo}). A curve carrying `arc` traces
 * that arc; its control points are the standard cubic approximation, kept so
 * that code which only knows cubics still works within ~0.03 % of the radius.
 */

export { ellipsePoint, arcAt, arcD1, arcD2 } from "./evaluate.js";
export { MAX_ARC_SWEEP, arcCurve, arcCurves } from "./curves.js";
export { subArc, reverseArc, transformArc, translateArc } from "./edit.js";
export { arcAreaTerm, arcExtrema } from "./measure.js";
export { sameEllipse } from "./same-ellipse.js";
export { arcLineHits } from "./line-hits.js";
