/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PressureOptions } from "../options.js";
import type { WidthStop } from "../types.js";

/**
 * Pen pressure samples turned into a width profile (Pressure Profiles).
 * Samples carry positions (`x`, `y`) so the profile follows the drawn
 * length, not the sampling rate.
 */
export function pressureProfile(
	samples: ReadonlyArray<{ x: number; y: number; pressure: number }>,
	options: PressureOptions = {}
): WidthStop[] {
	const min = options.minWidth ?? 0;
	const max = options.maxWidth ?? 10;
	const curve = options.curve ?? ((p: number) => p);

	if (samples.length === 0) {
		return [];
	}

	const s = [ 0 ];

	for (let i = 1; i < samples.length; i++) {
		s.push(s[ i - 1 ] + Math.hypot(
			samples[ i ].x - samples[ i - 1 ].x,
			samples[ i ].y - samples[ i - 1 ].y
		));
	}

	const total = s[ s.length - 1 ] || 1;
	let p = samples.map(q => Math.min(1, Math.max(0, q.pressure)));
	// Gaussian-like smoothing over arc length (a few passes of a 3-tap filter).
	const passes = Math.round((options.smoothing ?? 0.3) * 12);

	for (let k = 0; k < passes; k++) {
		p = p.map((v, i) => i === 0 || i === p.length - 1
			? v
			: (p[ i - 1 ] + 2 * v + p[ i + 1 ]) / 4);
	}

	return samples.map((_, i) => ({
		at: s[ i ] / total,
		width: min + (max - min) * curve(p[ i ])
	}));
}
