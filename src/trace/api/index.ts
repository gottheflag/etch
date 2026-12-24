/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Trace: vectorize raster images and hand-drawn strokes.
 *
 * Images are raw pixels — `{ width, height, data }` like `ImageData`, or
 * gray / RGB buffers with `channels` — so tracing works anywhere, not only
 * in browsers. Results are in pixel units.
 *
 * @example
 * import { Trace } from "@gottheflag/etch";
 *
 * const logo = Trace.bitmap(imageData, { threshold: "otsu" });
 * const layers = Trace.colors(imageData, { colors: 6 });
 * const lines = Trace.centerlines(scan).path;
 *
 * @module
 */

export { bitmap, colors, silhouette } from "./outlines.js";
export { shapes } from "./shapes.js";
export { centerlines, sketch } from "./strokes.js";
export type { ImageInput, InkSource, RGB, SketchKind } from "../types.js";
export type {
	TraceOptions,
	FitTraceOptions,
	TraceColorsOptions,
	SilhouetteOptions,
	CenterlineOptions,
	SketchOptions
} from "../options.js";
export type { Primitive } from "../../geometry/recognize/types.js";
export { quantize, otsu } from "../image/index.js";
export type { Layer, Shape, Stroke } from "./types.js";
