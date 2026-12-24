/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Cubic } from "./types.js";

import { dist, near } from "../vector.js";

/**
 * Largest absolute coordinate of the control polygon (for relative epsilons).
 */
export function extent(c: Cubic): number {
	return Math.max(
		Math.abs(c.p0.x), Math.abs(c.p0.y), Math.abs(c.p1.x), Math.abs(c.p1.y),
		Math.abs(c.p2.x), Math.abs(c.p2.y), Math.abs(c.p3.x), Math.abs(c.p3.y), 1
	);
}

/** Length of the control polygon (an upper bound of the arc length). */
export function hullLength(c: Cubic): number {
	return dist(c.p0, c.p1) + dist(c.p1, c.p2) + dist(c.p2, c.p3);
}

/** Whether all control points coincide (within `eps`). */
export function isPoint(c: Cubic, eps: number): boolean {
	return near(c.p0, c.p1, eps)
		&& near(c.p0, c.p2, eps)
		&& near(c.p0, c.p3, eps);
}
