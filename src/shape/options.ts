/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Options for {@link rectPath}. */
export interface RectOptions {
	x: number;
	y: number;
	width: number;
	height: number;
	/**
	 * Corner radius: one value, or
	 * `[topLeft, topRight, bottomRight, bottomLeft]`.
	 * Radii are scaled down together when they do not fit (CSS rules).
	 */
	radius?: number | readonly [ number, number, number, number ];
}
