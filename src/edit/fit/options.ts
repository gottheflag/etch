/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Options for {@link fitCurve}. */
export interface FitOptions {
	/**
	 * Maximum distance between the (filtered) points and the fitted curve.
	 * Default `1`.
	 */
	tolerance?: number;
	/**
	 * Treat the points as a closed loop (first point repeated at the end is
	 * optional).
	 */
	closed?: boolean;
	/**
	 * Turning angle in degrees above which a point is kept as a corner instead
	 * of being smoothed through. The angle is measured over a short distance
	 * (a few times `tolerance`), not between neighbouring samples, so sampling
	 * jitter does not create corners. Default `60`. Use `180` to never keep
	 * corners.
	 */
	cornerAngle?: number;
	/**
	 * Noise filtering applied to the samples before fitting, from `0` (none,
	 * the default: the curve stays within `tolerance` of every sample) to `1`
	 * (strong). Corners are never moved and filtering does not shrink curves.
	 * A run between corners whose samples all lie within `tolerance` of one
	 * straight line becomes a single straight segment on that line (open
	 * ends move onto it, by at most twice `tolerance`). Use it for jittery
	 * input such
	 * as mouse, pen or touch strokes.
	 */
	smoothing?: number;
	/**
	 * Continuity between the fitted curves: `"g1"` (one tangent at every
	 * smooth joint, the default) or `"g2"` (matching curvature too, within
	 * `tolerance` of the G1 fit).
	 */
	continuity?: "g1" | "g2";
}
