/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Curve, PathLocation } from "../types.js";

/** Result of {@link nearestPoint}. */
export interface NearestResult extends PathLocation {
	/** The nearest point on the path. */
	point: Vector;
	/** Distance from the query point. */
	distance: number;
}

export interface Mono {
	c: Curve;
	t0: number;
	t1: number;
	y0: number;
	y1: number;
	minX: number;
	maxX: number;
}
