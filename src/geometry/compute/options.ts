/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Options shared by the functions that flatten curves. */
export interface ComputeOptions {
	/**
	 * Largest distance between curves and the polylines standing in for them.
	 * Default: 1/10000 of the size.
	 */
	tolerance?: number;
}
