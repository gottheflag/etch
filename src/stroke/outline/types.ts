/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Cubic } from "../../math/bezier/types.js";
import type { Vector } from "../../types.js";

/** A piece of a segment with uniform offset behaviour. */
export interface Piece {
	seg: Cubic;
	a: number;
	b: number;
	/** `1`: left offset reversed, `-1`: right offset reversed, `0`: regular. */
	reversed: 0 | 1 | -1;
	tIn: Vector;
	tOut: Vector;
}

export interface SideResult {
	start: Vector;
	end: Vector;
	segments: Cubic[];
}
