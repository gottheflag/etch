/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { LineJoin } from "../../stroke/types.js";
import type { PathfinderOptions } from "../../pathfinder/options.js";
import type { Vector } from "../../types.js";

/** Options for {@link splitRadial}. */
export interface SplitRadialOptions extends PathfinderOptions {
	/** Number of slices (a positive integer). */
	count: number;
	/** Centre of the cut. Default: the centre of the shape's bounds. */
	center?: Vector;
	/**
	 * Angle of the first cut, degrees (0 = right, 90 = down on screen).
	 * Default `-90` (straight up). Slices follow clockwise on screen.
	 */
	startAngle?: number;
	/** Width of the gap between slices. Default `0`. */
	gap?: number;
}

/** Options for {@link splitRings}. */
export interface SplitRingsOptions extends PathfinderOptions {
	/** Number of rings. Default `5` (ignored when `width` is given). */
	count?: number;
	/** Width of each ring. Default: from `count`. */
	width?: number;
	/**
	 * `"circle"` (default): circles around `center`. `"contour"`: rings that
	 * follow the outline, each one a fixed distance further inside.
	 */
	mode?: "circle" | "contour";
	/** Centre of the circles. Default: the centre of the shape's bounds. */
	center?: Vector;
	/**
	 * Corner style of `"contour"` rings. Default `"round"`, which is also the
	 * fastest (each ring comes from the previous one); `"miter"` keeps
	 * inner corners sharp but offsets the whole shape for every ring.
	 */
	join?: LineJoin;
	/** Width of the gap between rings. Default `0`. */
	gap?: number;
}

/** Options for {@link splitStripes}. */
export interface SplitStripesOptions extends PathfinderOptions {
	/** Number of stripes. Default `6` (ignored when `width` is given). */
	count?: number;
	/** Width of each stripe. Default: from `count`. */
	width?: number;
	/**
	 * Direction the stripes run in, degrees (0 = horizontal stripes, 90 =
	 * vertical). Default `0`.
	 */
	angle?: number;
	/** Width of the gap between stripes. Default `0`. */
	gap?: number;
	/**
	 * Shift of the stripe pattern across the stripes (with `width`).
	 * Default `0`: the first stripe starts at the shape's edge.
	 */
	offset?: number;
}

/** Options for {@link shatter}. */
export interface ShatterOptions extends PathfinderOptions {
	/** Number of pieces (random sites). Default `12`. */
	count?: number;
	/** Seed of the random sites. Default `1`. */
	seed?: number;
	/**
	 * Rounds of relaxation that even out the piece sizes (Lloyd's
	 * algorithm); `0` keeps them fully random. Default `2`.
	 */
	relax?: number;
	/** Use these sites instead of random ones (`count` and `seed` unused). */
	sites?: readonly Vector[];
	/** Width of the gap between pieces. Default `0`. */
	gap?: number;
}

/** Options for {@link lowPoly}. */
export interface LowPolyOptions extends PathfinderOptions {
	/** Number of random points inside the shape. Default `30`. */
	count?: number;
	/**
	 * Spacing of the points placed along the outline, so the triangles
	 * follow it. Default: the mean spacing of the inside points.
	 */
	detail?: number;
	/** Seed of the random points. Default `1`. */
	seed?: number;
	/** Width of the gap between triangles. Default `0`. */
	gap?: number;
}
