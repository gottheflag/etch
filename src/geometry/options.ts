/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Options for {@link continuity}. */
export interface ContinuityOptions {
	/**
	 * Largest turn, in degrees, still counted as tangent-continuous (G1).
	 * Default `0.01`.
	 */
	angle?: number;
	/**
	 * Largest relative curvature difference still counted as G2. Default
	 * `1e-3`.
	 */
	curvature?: number;
}

/** Options for {@link deviation}. */
export interface DeviationOptions {
	/**
	 * Sample spacing along the curves, in user units. Default: 1/64 of the
	 * larger path's size.
	 */
	step?: number;
}
