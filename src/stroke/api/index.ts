/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Stroke: turn strokes into filled outlines (Illustrator **Outline Stroke**).
 *
 * @example
 * import { Path, Stroke } from "@gottheflag/etch";
 *
 * const outline = Stroke.outline(Path.parse("M0 0 L40 0"), { width: 8, cap:
 * "round", clean: true });
 * outline.toString(); // fill with fill-rule="nonzero"
 *
 * @module
 */

export { outline, fromElement, options } from "./outline.js";
export { variable, aligned, nonScaling } from "./variants.js";
export { brush, pattern } from "./along.js";
export type {
	AttributeSource,
	StrokableTag,
	LineCap,
	LineJoin,
	WidthStop,
	WidthProfile,
	CapStyle,
	CapShape,
	StrokeAlignment
} from "../types.js";
export type {
	StrokeOptions,
	VariableStrokeOptions,
	AlignedStrokeOptions,
	PressureOptions,
	BrushOptions,
	PatternOptions
} from "../options.js";
export { pressureProfile } from "../profiles/pressure.js";
export { morphProfile } from "../profiles/morph.js";
export { widthAt } from "../profiles/width.js";
