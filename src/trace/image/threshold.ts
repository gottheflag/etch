/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Field } from "../types.js";

/**
 * Otsu's threshold of a field: the split that best separates its values
 * into two classes (maximum between-class variance), reported as the level
 * midway between the two class means, in [0, 1].
 */
export function otsu(field: Field): number {
	const bins = 256;
	const hist = new Float64Array(bins);

	for (const v of field.data) {
		hist[ Math.min(bins - 1, Math.max(0, Math.floor(v * bins))) ]++;
	}

	const total = field.data.length;
	let sum = 0;

	for (let i = 0; i < bins; i++) {
		sum += i * hist[ i ];
	}

	let wB = 0;
	let sumB = 0;
	let best = -1;
	let level = 0.5;

	for (let i = 0; i < bins; i++) {
		wB += hist[ i ];

		if (wB === 0) {
			continue;
		}

		const wF = total - wB;

		if (wF === 0) {
			break;
		}

		sumB += i * hist[ i ];

		const mB = sumB / wB;
		const mF = (sum - sumB) / wF;
		const between = wB * wF * (mB - mF) ** 2;

		// The level is midway between the two class means, so iso-contours sit
		// where an edge is half covered.
		if (between > best) {
			best = between;
			level = ((mB + mF) / 2 + 0.5) / bins;
		}
	}

	return level;
}

/** A binary mask (1 = inside) of `field > level`. */
export function maskOf(field: Field, level: number): Uint8Array {
	const m = new Uint8Array(field.data.length);

	for (let i = 0; i < m.length; i++) {
		m[ i ] = field.data[ i ] > level ? 1 : 0;
	}

	return m;
}
