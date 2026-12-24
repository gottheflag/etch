/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ArcInfo } from "../types.js";
import { arcAt } from "./evaluate.js";

/**
 * Exact signed area term `½∫(x dy − y dx)` of the arc, measured with
 * `(ox, oy)` as the origin.
 */
export function arcAreaTerm(a: ArcInfo, ox: number, oy: number): number {
	const p0 = arcAt(a, 0);
	const p1 = arcAt(a, 1);
	const cx = a.center.x - ox;
	const cy = a.center.y - oy;

	// ½ [ C × (P1 − P0) + rx · ry · sweep ]
	return 0.5 * (cx * (p1.y - p0.y)
		- cy * (p1.x - p0.x)
		+ a.rx * a.ry * a.sweep);
}

/** Parameters in `(0, 1)` where `dx/dt` or `dy/dt` vanishes, sorted. */
export function arcExtrema(a: ArcInfo): number[] {
	const cr = Math.cos(a.rotation);
	const sr = Math.sin(a.rotation);

	// x(θ) = cx + rx cr cos θ − ry sr sin θ: dx/dθ = 0 at tan θ = −ry sr / (rx
	// cr).
	const thetas = [
		Math.atan2(-a.ry * sr, a.rx * cr),
		Math.atan2(a.ry * cr, a.rx * sr)
	];

	const out: number[] = [];

	for (const base of thetas) {
		for (const th of [ base, base + Math.PI ]) {
			// Every angle congruent to th that falls inside the sweep.
			let t = (th - a.start) / a.sweep;
			const period = (2 * Math.PI) / Math.abs(a.sweep);

			t -= Math.floor(t / period) * period;

			for (; t < 1; t += period) {
				if (t > 1e-12 && t < 1 - 1e-12) {
					out.push(t);
				}
			}
		}
	}

	return out.sort((p, q) => p - q);
}
