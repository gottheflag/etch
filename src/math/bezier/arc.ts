/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Cubic } from "./types.js";

/**
 * Number of cubic pieces needed to approximate a circular arc of `radius`
 * sweeping `sweep` radians within `tolerance` (radial error of the standard
 * `4/3·tan(θ/4)` construction ≈ `r · 0.000273 · (θ / 90°)⁶`).
 */
export function arcPieces(
	radius: number,
	sweep: number,
	tolerance: number
): number {
	const abs = Math.abs(sweep);

	if (abs < 1e-12) {
		return 0;
	}

	let n = Math.max(1, Math.ceil(abs / (Math.PI / 2)));

	while (n < 64
		&& radius * 2.73e-4 * Math.pow(
			abs / n / (Math.PI / 2),
			6
		) > tolerance) {
		n++;
	}

	return n;
}

/**
 * Cubic approximation of a circular arc around `center` from angle `start`
 * sweeping `sweep` radians (positive = towards the left normal / increasing
 * angle).
 */
export function arcCubics(
	center: Vector,
	radius: number,
	start: number,
	sweep: number,
	tolerance: number
): Cubic[] {
	const n = arcPieces(radius, sweep, tolerance);
	const out: Cubic[] = [];
	const step = sweep / n;
	const k = (4 / 3) * Math.tan(step / 4) * radius;

	for (let i = 0; i < n; i++) {
		const a0 = start + i * step;
		const a1 = a0 + step;
		const c0 = Math.cos(a0);
		const s0 = Math.sin(a0);
		const c1 = Math.cos(a1);
		const s1 = Math.sin(a1);

		out.push({
			p0: { x: center.x + radius * c0, y: center.y + radius * s0 },
			p1: {
				x: center.x + radius * c0 - k * s0,
				y: center.y + radius * s0 + k * c0
			},
			p2: {
				x: center.x + radius * c1 + k * s1,
				y: center.y + radius * s1 - k * c1
			},
			p3: { x: center.x + radius * c1, y: center.y + radius * s1 }
		});
	}

	return out;
}
