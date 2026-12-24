/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Matrix } from "../../transform/matrix/types.js";
import type { Vector } from "../../types.js";

/** A mirror axis found by {@link symmetry}. */
export interface SymmetryAxis {
	/** A point on the axis (the shape's centroid). */
	point: Vector;
	/** Angle of the axis, radians, in [0, π). */
	angle: number;
	/** Largest distance between the shape and its mirror image. */
	error: number;
}

/** Result of {@link symmetry}. */
export interface Symmetry {
	/** Mirror axes, through the centroid. */
	axes: SymmetryAxis[];
	/**
	 * Order of rotational symmetry (1 when none): the shape maps onto itself
	 * turned by 360° / order.
	 */
	rotation: number;
	center: Vector;
}

/** Result of {@link similarity}. */
export interface Similarity {
	/**
	 * Maps the first shape onto the second (rotation, uniform scale,
	 * translation, optionally a mirror).
	 */
	transform: Matrix;
	/** Scale factor of `transform`. */
	scale: number;
	/** Whether `transform` mirrors. */
	mirrored: boolean;
	/** Largest distance between the mapped first shape and the second. */
	error: number;
	/**
	 * The shapes are the same up to rotation, scale and position
	 * (`error ≤ tolerance`).
	 */
	similar: boolean;
	/** Similar with scale 1 (same size). */
	congruent: boolean;
}
