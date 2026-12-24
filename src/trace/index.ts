/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Vectorization: raster images and hand-drawn strokes to paths
 * (low-level functions returning `CurvePath`).
 */

export {
	pixel,
	inkField,
	otsu,
	maskOf,
	distanceTransform,
	quantize,
	hex
} from "./image/index.js";
export type {
	ImageInput,
	Field,
	InkSource,
	RGB,
	Quantized,
	ColorLayer,
	DetectedShape,
	Centerlines,
	SketchKind,
	CleanStroke
} from "./types.js";
export { isoContours } from "./contours.js";
export { polygonArea, inPolygon } from "./polygon.js";
export {
	fitEllipse,
	fitRect,
	simplifyLoop,
	fitPolygon,
	detectPrimitive,
	primitivePath
} from "./primitives/index.js";
export type { Primitive } from "../geometry/recognize/types.js";
export type {
	FitTraceOptions,
	TraceOptions,
	TraceColorsOptions,
	SilhouetteOptions,
	CenterlineOptions,
	SketchOptions
} from "./options.js";
export { fitOutlines, fitLoop } from "./fit.js";
export { traceBitmap } from "./bitmap.js";
export { traceColors } from "./colors.js";
export { silhouette } from "./silhouette.js";
export { detectShapes } from "./shapes.js";
export { traceCenterlines } from "./centerline.js";
export { thin } from "./thin.js";
export { cleanSketch } from "./sketch.js";
