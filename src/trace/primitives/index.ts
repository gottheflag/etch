/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Primitive detection on point loops: circles, ellipses, rectangles and
 * polygons, each accepted only when every point lies within the tolerance
 * of it. Used to turn traced outlines and hand-drawn strokes into clean
 * geometry.
 */

export { fitEllipse } from "./ellipse.js";
export { fitRect } from "./rect.js";
export { simplifyLoop, fitPolygon } from "./polygon.js";
export { detectPrimitive } from "./detect.js";
export { primitivePath } from "./path.js";
