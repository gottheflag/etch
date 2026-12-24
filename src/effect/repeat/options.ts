/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import type { OperandInput } from "../../pathfinder/types.js";
import type { Vector } from "../../types.js";

/** Options for {@link repeatRadial}. */
export interface RepeatRadialOptions {
	/** Number of copies, the original's place included. */
	count: number;
	/**
	 * Centre of the ring. Default: `radius` below the shape's centre, so the
	 * first copy stays where the shape is.
	 */
	center?: Vector;
	/**
	 * Distance from the centre to each copy's centre. Default: the shape's
	 * distance from `center`, or its larger side when there is no `center`.
	 */
	radius?: number;
	/**
	 * Angle of the first copy, degrees (0 = right, 90 = down). Default: where
	 * the shape already is (straight up without a `center`).
	 */
	startAngle?: number;
	/** Turn each copy to face the centre like the first. Default `true`. */
	rotate?: boolean;
}

/** Options for {@link repeatGrid}. */
export interface RepeatGridOptions {
	/** Number of rows (a positive integer). */
	rows: number;
	/** Number of columns (a positive integer). */
	columns: number;
	/** Space between copies: one value or `{ x, y }`. Default `0`. */
	gap?: number | { x?: number; y?: number };
	/**
	 * Shift every other row by `x` and every other column by `y`, for brick
	 * and staggered layouts. Default none.
	 */
	shift?: { x?: number; y?: number };
}

/** Options for {@link repeatMirror}. */
export interface RepeatMirrorOptions {
	/**
	 * The mirror line: a point on it and its angle in degrees (90 =
	 * vertical). Default: vertical, along the right edge of the shape.
	 */
	axis?: {
		point?: Vector;
		angle?: number;
	};
}

/** Options for {@link scatter}. */
export interface ScatterOptions {
	/** Number of copies (the most, with `spacing`). */
	count: number;
	/** Spread the copies along this path. */
	along?: PathInput;
	/** Spread the copies inside this shape. */
	inside?: OperandInput;
	/**
	 * Inside a shape: keep copies at least this far apart (Poisson-disk).
	 * Default: fully random positions.
	 */
	spacing?: number;
	/**
	 * Along a path: random shift of each copy along it, as a share of the
	 * step between copies (`0`–`1`). Default `0` (even steps).
	 */
	jitter?: number;
	/** Scale: one value, or `[ min, max ]` for a random one. Default `1`. */
	scale?: number | readonly [ number, number ];
	/** Rotation, degrees: one value or `[ min, max ]`. Default `0`. */
	rotation?: number | readonly [ number, number ];
	/**
	 * Along a path: turn each copy with the path's direction. Default `false`.
	 */
	align?: boolean;
	/** Seed of the random choices. Default `1`. */
	seed?: number;
}
