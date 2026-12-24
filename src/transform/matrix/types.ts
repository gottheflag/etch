/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * A 2D affine matrix in SVG order: `matrix(a b c d e f)` maps `(x, y)` to
 * `(a·x + c·y + e, b·x + d·y + f)`.
 */
export interface Matrix {
	a: number;
	b: number;
	c: number;
	d: number;
	e: number;
	f: number;
}

/** Components of a matrix as produced by {@link decomposeMatrix}. */
export interface MatrixParts {
	/** Translation x. */
	translateX: number;
	/** Translation y. */
	translateY: number;
	/** Rotation in degrees. */
	rotation: number;
	/** Scale along the (rotated) x axis; negative when the matrix mirrors. */
	scaleX: number;
	/** Scale along the (rotated) y axis. */
	scaleY: number;
	/** Skew along x in degrees. */
	skewX: number;
}
