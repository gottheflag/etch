/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Fill effects: lines, rings, spirals and points generated inside a shape
 * and clipped to it, for illustration, engraving looks and pen plotters.
 */

export { hatch, crossHatch } from "./hatch.js";
export { contourFill } from "./contour-fill.js";
export { spiralFill } from "./spiral-fill.js";
export { stipple, dots } from "./stipple.js";
export type {
	HatchOptions,
	CrossHatchOptions,
	ContourFillOptions,
	SpiralFillOptions,
	StippleOptions
} from "./options.js";
