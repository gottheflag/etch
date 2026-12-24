/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../geometry/types.js";
import type { Vector } from "../types.js";
import type { SnapKind } from "./types.js";

/**
 * Which targets {@link snapTargets} collects. All default to `true` except
 * `intersections`.
 */
export interface SnapTargetOptions {
	anchors?: boolean;
	midpoints?: boolean;
	centers?: boolean;
	bounds?: boolean;
	/**
	 * Intersections between and within the paths (more expensive). Default
	 * `false`.
	 */
	intersections?: boolean;
}

/** Options for {@link snapPoint}. */
export interface SnapOptions {
	/** Maximum snapping distance. Default `8`. */
	radius?: number;
	/** Paths whose outline can be snapped to anywhere (lowest priority). */
	paths?: readonly PathInput[];
	/**
	 * Grid spacing (and optional origin) for grid snapping (lowest priority
	 * after paths).
	 */
	grid?: { size: number; origin?: Vector };
	/** Priority of target kinds: earlier wins when distances are similar. */
	priority?: readonly SnapKind[];
}
