/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathfinderOptions } from "../../pathfinder/options.js";
import type { LineJoin } from "../../stroke/types.js";
import type { Vector } from "../../types.js";

/** Options for {@link hatch}. */
export interface HatchOptions extends PathfinderOptions {
	/** Distance between lines. */
	spacing: number;
	/** Direction of the lines, degrees (0 = horizontal). Default `45`. */
	angle?: number;
	/** Shift of the lines across their direction. Default `0`. */
	offset?: number;
	/**
	 * Run every other line backwards, so a pen plotter draws back and forth
	 * without long moves. Default `true`.
	 */
	alternate?: boolean;
}

/** Options for {@link crossHatch}. */
export interface CrossHatchOptions extends Omit<HatchOptions, "angle"> {
	/** Directions of the layers, degrees. Default `[ 45, -45 ]`. */
	angles?: readonly number[];
}

/** Options for {@link contourFill}. */
export interface ContourFillOptions extends PathfinderOptions {
	/** Distance between the rings. */
	spacing: number;
	/** Corner style of the rings. Default `"round"`. */
	join?: LineJoin;
	/** Include the outline itself as the first ring. Default `false`. */
	outline?: boolean;
	/** Stop after this many rings. Default: until the shape is used up. */
	limit?: number;
}

/** Options for {@link spiralFill}. */
export interface SpiralFillOptions extends PathfinderOptions {
	/** Distance between turns. */
	spacing: number;
	/** Centre of the spiral. Default: the centre of the shape's bounds. */
	center?: Vector;
	/** Angle the spiral starts at, degrees. Default `0`. */
	angle?: number;
	/** `true` (default) turns clockwise on screen when going out. */
	clockwise?: boolean;
}

/** Options for {@link stipple}. */
export interface StippleOptions extends PathfinderOptions {
	/** Smallest distance between two points. */
	spacing: number;
	/** Seed of the random placement. Default `1`. */
	seed?: number;
	/**
	 * Chance (0–1) of keeping a point at a position, for shading: points
	 * thin out where it is low. Default: every point is kept.
	 */
	density?: (point: Vector) => number;
	/** Most points to place. Default `100000`. */
	limit?: number;
}
