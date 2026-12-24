/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Recognition of exact geometry in approximate paths: circular and
 * elliptical arcs in cubic curves, and primitive shapes (rectangles,
 * rounded rectangles, circles, ellipses, polygons) in contours.
 */

export { recognizeArcs } from "./arcs.js";
export { recognizeShape } from "./shape.js";
export type { RecognizeArcsOptions, RecognizeShapeOptions } from "./options.js";
export type { Primitive } from "./types.js";
