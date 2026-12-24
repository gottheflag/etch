/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathfinderOptions } from "../../pathfinder/options.js";
import type { LineJoin } from "../../stroke/types.js";

/** Options for {@link longShadow}. */
export interface LongShadowOptions extends PathfinderOptions {
	/** Length of the shadow. */
	length: number;
	/**
	 * Direction the shadow falls, degrees (0 = right, 90 = down). Default `45`.
	 */
	angle?: number;
	/**
	 * Keep the shape's own area in the shadow. Default `false`: the shadow
	 * only covers what lies outside the shape.
	 */
	withShape?: boolean;
}

/** Options for {@link extrude}. */
export interface ExtrudeOptions extends PathfinderOptions {
	/** Depth of the extrusion. */
	depth: number;
	/** Direction the shape is pushed back, degrees. Default `45`. */
	angle?: number;
}

/** Options for {@link multiOutline}. */
export interface MultiOutlineOptions extends PathfinderOptions {
	/** Number of rings. Default `3`. */
	count?: number;
	/** Width of each ring. Default `2`. */
	width?: number;
	/**
	 * Space between the shape and the first ring, and between rings. Default
	 * `2`.
	 */
	gap?: number;
	/**
	 * `"outside"` (default) rings around the shape, `"inside"` rings within
	 * it (an inline).
	 */
	side?: "outside" | "inside";
	/** Corner style of the rings. Default `"round"`. */
	join?: LineJoin;
}
