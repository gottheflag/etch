/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Options for {@link validatePath} and {@link repairPath}. */
export interface ValidateOptions {
	/**
	 * Distances up to this count as zero. Default `1e-9 ×` the largest
	 * coordinate (at least `1e-9`).
	 */
	tolerance?: number;
	/**
	 * Also look for crossings (slower). Default `true` for validation, ignored
	 * by repair.
	 */
	intersections?: boolean;
}
