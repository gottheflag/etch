/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Options for {@link warpPath}. */
export interface WarpOptions {
	/**
	 * Largest distance between the result and the exact image of the path.
	 * Default: 1/1000 of the path's size.
	 */
	tolerance?: number;
	/**
	 * Deepest subdivision per curve (each level halves the curve). Default
	 * `12`.
	 */
	maxDepth?: number;
}
