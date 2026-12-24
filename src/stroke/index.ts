/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

export { outlineStroke } from "./stroke.js";
export { outlineElement } from "./outline-element.js";
export { strokeOptionsFromAttributes } from "./attributes.js";
export type {
	AttributeSource,
	StrokableTag,
	LineCap,
	LineJoin,
	StrokeOutline,
	CapStyle,
	CapShape,
	StrokeAlignment,
	WidthStop,
	WidthProfile
} from "./types.js";
export type {
	StrokeOptions,
	VariableStrokeOptions,
	AlignedStrokeOptions,
	PressureOptions,
	BrushOptions,
	PatternOptions
} from "./options.js";
export { variableStroke } from "./variable/index.js";
export { alignedStroke } from "./aligned.js";
export { nonScalingStroke } from "./non-scaling.js";
export { pressureProfile, morphProfile, widthAt } from "./profiles/index.js";
export { brushAlongPath } from "./brush.js";
export { patternAlongPath } from "./pattern.js";
