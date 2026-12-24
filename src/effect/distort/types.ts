/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";

/**
 * A circular arc: centre, radius, start angle and signed sweep, and its ends.
 */
export interface Arc {
	c: Vector;
	r: number;
	a0: number;
	sweep: number;
	start: Vector;
	end: Vector;
}
