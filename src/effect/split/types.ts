/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import type { Vector } from "../../types.js";

/** A slice of {@link splitRadial}. */
export interface RadialPiece<P = CurvePath> {
	/** Position of the slice, clockwise from `startAngle`. */
	index: number;
	/** Angle where the slice starts, degrees. */
	startAngle: number;
	/** Angle where the slice ends, degrees. */
	endAngle: number;
	/** The part of the shape in the slice (curves and holes kept). */
	path: P;
}

/** A ring of {@link splitRings}. */
export interface RingPiece<P = CurvePath> {
	/** Position of the ring, from the centre (or the outline) inwards out. */
	index: number;
	/**
	 * Where the ring starts: distance from the centre (`"circle"`) or from the
	 * outline (`"contour"`).
	 */
	from: number;
	/** Where the ring ends, measured like `from`. */
	to: number;
	/** The part of the shape in the ring. */
	path: P;
}

/** A stripe of {@link splitStripes}. */
export interface StripePiece<P = CurvePath> {
	/** Position of the stripe, across the stripes. */
	index: number;
	/** Where the stripe starts, measured across the stripes. */
	from: number;
	/** Where the stripe ends, measured across the stripes. */
	to: number;
	/** The part of the shape in the stripe. */
	path: P;
}

/** A piece of {@link shatter}. */
export interface ShatterPiece<P = CurvePath> {
	/** Index of the piece's site. */
	index: number;
	/** The site the piece grew around. */
	site: Vector;
	/** The part of the shape in the piece. */
	path: P;
}

/** A triangle of {@link lowPoly}. */
export interface LowPolyPiece<P = CurvePath> {
	/** Index of the triangle. */
	index: number;
	/** The triangle's corners before clipping to the shape. */
	triangle: [ Vector, Vector, Vector ];
	/** The part of the shape in the triangle. */
	path: P;
}
