/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Options for {@link toCurvePath}. */
export interface ToCurveOptions {
	/**
	 * Maximum deviation of the cubic approximation stored with each arc piece
	 * (arcs stay exact in `Curve.arc`; only code that ignores it sees the
	 * cubic). Default: quarter-turn pieces (≤ 0.03 % of the radius).
	 */
	tolerance?: number;
}

/** Options for serializing a {@link CurvePath}. */
export interface PathDataOptions {
	/** Decimal places kept in the output. Default `3`. */
	precision?: number;
	/**
	 * Write arc curves (see `Curve.arc`) as SVG `A` commands, joining
	 * consecutive pieces of the same ellipse into one command. Default
	 * `true`; `false` writes their cubic approximation (`C`).
	 */
	arcs?: boolean;
}
