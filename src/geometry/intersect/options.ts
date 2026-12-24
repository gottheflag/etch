/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Options for intersection queries. */
export interface IntersectOptions {
	/**
	 * Distance under which points are considered coincident. Defaults to a
	 * scale-aware `1e-9 × magnitude` of the coordinates.
	 */
	tolerance?: number;
}
