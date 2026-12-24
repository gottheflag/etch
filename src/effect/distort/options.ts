/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";

/** How the new points are joined: straight corners or smooth curves. */
export type PointStyle = "corner" | "smooth";

/** Options for {@link zigZag}. */
export interface ZigZagOptions {
	/** Distance of each ridge from the path. Default `5`. */
	size?: number;
	/** Ridges per segment of the path. Default `4`. */
	ridges?: number;
	/** `"corner"` (default) for sharp zig-zags, `"smooth"` for waves. */
	points?: PointStyle;
}

/** Options for {@link roughen}. */
export interface RoughenOptions {
	/** Largest distance a point moves, in each direction. Default `5`. */
	size?: number;
	/** Points per 100 units of length. Default `10`. */
	detail?: number;
	/** `"corner"` (default) for jagged edges, `"smooth"` for wobbly ones. */
	points?: PointStyle;
	/** Seed of the random moves. Default `1`. */
	seed?: number;
}

/** Options for {@link puckerBloat}. */
export interface PuckerBloatOptions {
	/**
	 * Negative puckers (handles pulled towards the centre: spiky shapes),
	 * positive bloats (handles pushed out: puffy shapes). `-1` pulls the
	 * handles onto the centre, `1` doubles their distance from it.
	 */
	amount: number;
	/** Centre the handles move from. Default: the centre of the bounds. */
	center?: Vector;
}

/** Options for {@link scallop}. */
export interface ScallopOptions {
	/**
	 * Number of scallops per contour, about: corners always start a scallop,
	 * so the count is spread over the stretches between them. Default `12`
	 * (unless `width`).
	 */
	count?: number;
	/** Approximate width of each scallop (its chord). */
	width?: number;
	/**
	 * Depth of each scallop, `0`–`1` of half its width: `1` (default) gives
	 * half circles, smaller values flatter arcs.
	 */
	depth?: number;
	/**
	 * `"out"` (default) bulges away from a closed shape (to the left of the
	 * direction of travel on screen, for open paths); `"in"` bulges the
	 * other way.
	 */
	direction?: "out" | "in";
}
