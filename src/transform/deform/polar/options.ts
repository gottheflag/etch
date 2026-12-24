/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Box } from "../../../geometry/types.js";
import type { Vector } from "../../../types.js";
import type { WarpOptions } from "../../options.js";
import type { DeformOptions } from "../options.js";

/** Options for {@link polarWarp}. */
export interface PolarOptions extends DeformOptions {
	/** Centre of the ring. Default: the centre of the frame. */
	center?: Vector;
	/**
	 * Radius the frame's bottom edge lands on. Default: chosen so the
	 * frame's middle line keeps its length (radius `width / sweep` there),
	 * which keeps the shape's proportions.
	 */
	innerRadius?: number;
	/**
	 * Radius the frame's top edge lands on. Default: `innerRadius` + the
	 * frame's height.
	 */
	outerRadius?: number;
	/**
	 * Angle the frame's left edge lands on, degrees (0 = right, 90 = down on
	 * screen). Default `-90` (top).
	 */
	startAngle?: number;
	/** Angle the frame spans, degrees, clockwise on screen. Default `360`. */
	sweep?: number;
}

/** Options for {@link fromPolar}. */
export interface FromPolarOptions extends WarpOptions {
	center: Vector;
	/**
	 * The frame to unwrap into: the angle maps across its width, the radius
	 * down its height (outermost on top).
	 */
	bounds: Box;
	innerRadius: number;
	outerRadius: number;
	/** Default `-90`. */
	startAngle?: number;
	/** Default `360`. */
	sweep?: number;
}
