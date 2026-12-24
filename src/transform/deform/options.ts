/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Box } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import type { WarpOptions } from "../options.js";

/** Options shared by the deformations. */
export interface DeformOptions extends WarpOptions {
	/**
	 * The frame the deformation is defined on. Default: the path's bounding
	 * box.
	 */
	bounds?: Box;
}

/** Options for {@link bendAlongPath}. */
export interface BendOptions extends WarpOptions {
	/**
	 * The horizontal line of the path that lands on the spine. Default: the
	 * vertical middle of its bounds.
	 */
	baseline?: number;
	/**
	 * Where along the spine the path's left edge lands, in user units. Default
	 * `0`.
	 */
	offset?: number;
	/**
	 * Scale the path along the spine so its width matches the spine's length.
	 * Default `false`.
	 */
	stretch?: boolean;
}

/** Options for {@link twist}. */
export interface TwistOptions extends WarpOptions {
	/** Centre of the twist. Default: the centre of the path's bounds. */
	center?: Vector;
	/**
	 * Radius of influence; the twist fades to nothing there. Default: half the
	 * bounds' diagonal.
	 */
	radius?: number;
}

/** Options for {@link taper}. */
export interface TaperOptions extends DeformOptions {
	/**
	 * Axis the taper runs along. Default `"x"`: the height changes from left to
	 * right.
	 */
	axis?: "x" | "y";
	/** Scale across the axis at the start (left / top). Default `1`. */
	start?: number;
	/**
	 * Scale across the axis at the end (right / bottom). Default `0`: a point.
	 */
	end?: number;
}

/** Options for {@link inflate}. */
export interface InflateOptions extends WarpOptions {
	/** Centre. Default: the centre of the path's bounds. */
	center?: Vector;
	/** Radius of influence. Default: half the bounds' diagonal. */
	radius?: number;
}

/** Options for {@link wave}. */
export interface WaveOptions extends WarpOptions {
	/** Displacement at the crests, user units. */
	amplitude: number;
	/** Distance between crests, user units. */
	wavelength: number;
	/**
	 * `"x"` (default): the wave runs along x and moves points up and down.
	 * `"y"`: along y, moving points sideways.
	 */
	axis?: "x" | "y";
	/** Phase shift, degrees. Default `0`. */
	phase?: number;
}

/** Options for {@link ripple}. */
export interface RippleOptions extends WarpOptions {
	amplitude: number;
	wavelength: number;
	/** Centre of the rings. Default: the centre of the path's bounds. */
	center?: Vector;
	/**
	 * Distance over which the amplitude halves. Default: none (constant
	 * amplitude).
	 */
	decay?: number;
	/** Phase shift, degrees. Default `0`. */
	phase?: number;
}
