/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { quadraticRoots } from "../../math/bezier/roots.js";
import { arcExtrema } from "../arc/measure.js";
import type { Curve } from "../types.js";
import { coefficients } from "./roots.js";

/**
 * Parameters in `(0, 1)` where `dx/dt` or `dy/dt` is zero (x/y extrema),
 * sorted.
 */
export function extrema(c: Curve): number[] {
	if (c.line) {
		return [];
	}

	if (c.arc) {
		return arcExtrema(c.arc);
	}

	const out: number[] = [];

	for (const k of [ "x", "y" ] as const) {
		const [ a, b, cc ] = coefficients(
			c.p0[ k ],
			c.p1[ k ],
			c.p2[ k ],
			c.p3[ k ]
		);

		for (const t of quadraticRoots(3 * a, 2 * b, cc)) {
			if (t > 1e-12 && t < 1 - 1e-12) {
				out.push(t);
			}
		}
	}

	return out.sort((p, q) => p - q);
}

/**
 * Split parameters that make every piece monotone in both x and y, including
 * `0` and `1`.
 */
export function monotoneBreaks(c: Curve): number[] {
	const ts = [ 0 ];

	for (const t of extrema(c)) {
		if (t - ts[ ts.length - 1 ] > 1e-9) {
			ts.push(t);
		}
	}

	if (1 - ts[ ts.length - 1 ] > 1e-9) {
		ts.push(1);
	} else {
		ts[ ts.length - 1 ] = 1;
	}

	if (ts.length === 1) {
		ts.push(1);
	}

	return ts;
}
