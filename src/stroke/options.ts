/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
	LineJoin,
	LineCap,
	StrokeAlignment,
	WidthProfile,
	CapStyle
} from "./types.js";

/**
 * Options for {@link outlineStroke}. Names and defaults follow the SVG
 * stroke properties.
 */
export interface StrokeOptions {
	/** Stroke width in user units (`stroke-width`). Default `1`. */
	width?: number;
	/** Line join (`stroke-linejoin`). Default `"miter"`. */
	join?: LineJoin;
	/**
	 * Miter limit (`stroke-miterlimit`): the maximum ratio of miter length to
	 * stroke width before a miter join falls back to bevel. Default `4`.
	 */
	miterLimit?: number;
	/** Line cap (`stroke-linecap`). Default `"butt"`. */
	cap?: LineCap;
	/**
	 * Dash pattern in user units (`stroke-dasharray`). An odd number of values
	 * is repeated to make it even. Empty, all-zero or invalid (negative /
	 * non-finite) patterns mean a solid stroke.
	 */
	dashArray?: readonly number[];
	/** Offset into the dash pattern (`stroke-dashoffset`). Default `0`. */
	dashOffset?: number;
	/**
	 * Maximum distance, in user units, between the generated outline and the
	 * exact stroke boundary. Smaller values produce more curve segments.
	 * Default: `width / 200` (0.5 % of the stroke width).
	 */
	tolerance?: number;
	/**
	 * Decimal places used when writing {@link StrokeOutline.d}.
	 * Default: derived from `tolerance` (one digit finer than the tolerance).
	 */
	precision?: number;
	/**
	 * Merge overlapping parts of the outline (self-crossings, inner-corner
	 * pivots, overlapping dashes) into clean, non-overlapping contours, like
	 * Illustrator's Outline Stroke. Slower; the default `false` output is
	 * already exact under `fill-rule="nonzero"`.
	 */
	clean?: boolean;
}

/** Options for {@link alignedStroke}. */
export interface AlignedStrokeOptions extends Omit<StrokeOptions, "dashArray" | "dashOffset" | "clean" | "join" | "precision"> {
	/**
	 * `"center"` (SVG), `"inside"` / `"outside"` the filled shape (closed
	 * subpaths; open subpaths are stroked centred, like SVG 2
	 * `stroke-alignment`), or `"left"` / `"right"` of the path's direction
	 * (any subpath). Default `"center"`.
	 */
	align?: StrokeAlignment;
	/** Corner style. Default `"miter"`. */
	join?: LineJoin;
}

/** Options for {@link brushAlongPath}. */
export interface BrushOptions {
	/**
	 * Width the brush's height is scaled to. Default: the brush's own height.
	 */
	width?: number;
	/** Accuracy of the bent brush. Default: 1/500 of the width. */
	tolerance?: number;
}

/** Options for {@link patternAlongPath}. */
export interface PatternOptions {
	/** Space between tiles. Default `0`. */
	gap?: number;
	/**
	 * `"none"`: whole tiles from the start; `"space"`: whole tiles with the
	 * gap adjusted to fill the length; `"stretch"`: tiles stretched to fill
	 * it. Default `"space"`.
	 */
	fit?: "none" | "space" | "stretch";
	/**
	 * Turn tiles with the path (`true`) or keep them upright. Default `true`.
	 */
	rotate?: boolean;
	/**
	 * Bend tiles along the path instead of placing them rigidly. Default
	 * `false`.
	 */
	bend?: boolean;
	/** Uniform tile scale. Default `1`. */
	scale?: number;
	/**
	 * Offset across the path (positive: to the left, as seen on screen).
	 * Default `0`.
	 */
	offset?: number;
	/** Accuracy when bending. Default: 1/500 of the tile height. */
	tolerance?: number;
}

/** Options for {@link pressureProfile}. */
export interface PressureOptions {
	/** Width at zero pressure. Default `0`. */
	minWidth?: number;
	/** Width at full pressure (1). Default `10`. */
	maxWidth?: number;
	/**
	 * Response curve applied to the pressure before mapping (e.g.
	 * `p => p ** 0.6`). Default: linear.
	 */
	curve?: (pressure: number) => number;
	/** Smoothing of the pressure samples, 0 (none) to 1. Default `0.3`. */
	smoothing?: number;
}

/** Options for {@link variableStroke}. */
export interface VariableStrokeOptions {
	/** Width profile. Default `1`. */
	width?: WidthProfile;
	/**
	 * Interpolation between width stops: `"linear"` or `"smooth"` (monotone, no
	 * overshoot). Default `"smooth"`.
	 */
	interpolation?: "linear" | "smooth";
	/** Corner style. Default `"miter"`. */
	join?: LineJoin;
	/** Miter limit. Default `4`. */
	miterLimit?: number;
	/** Cap at the start of open subpaths. Default `"butt"`. */
	startCap?: CapStyle;
	/** Cap at the end of open subpaths. Default `"butt"`. */
	endCap?: CapStyle;
	/**
	 * Largest distance between the outline and the exact stroke boundary.
	 * Default: 1/200 of the largest width.
	 */
	tolerance?: number;
}
