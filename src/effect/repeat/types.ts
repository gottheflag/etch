/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import type { Matrix } from "../../transform/matrix/types.js";

/**
 * A copy made by a repeat effect: its transform (so an editor can keep live
 * instances of the original) and the transformed path.
 */
export interface RepeatCopy<P = CurvePath> {
	/** Position of the copy in the repeat. */
	index: number;
	/** Transform from the original to this copy. */
	matrix: Matrix;
	/** The original, transformed. */
	path: P;
}

/** A copy made by {@link repeatGrid}. */
export interface GridCopy<P = CurvePath> extends RepeatCopy<P> {
	/** Row, from the top. */
	row: number;
	/** Column, from the left. */
	column: number;
}
