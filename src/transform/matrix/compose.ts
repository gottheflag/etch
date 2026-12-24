/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { identityMatrix } from "./create.js";
import type { Matrix } from "./types.js";

/** `m × n`: apply `n` first, then `m` (SVG `transform="m n"` order). */
export function multiplyMatrix(m: Matrix, n: Matrix): Matrix {
	return {
		a: m.a * n.a + m.c * n.b,
		b: m.b * n.a + m.d * n.b,
		c: m.a * n.c + m.c * n.d,
		d: m.b * n.c + m.d * n.d,
		e: m.a * n.e + m.c * n.f + m.e,
		f: m.b * n.e + m.d * n.f + m.f
	};
}

/**
 * Compose matrices in SVG order: `composeMatrices(a, b, c)` =
 * `transform="a b c"`.
 */
export function composeMatrices(...ms: Matrix[]): Matrix {
	return ms.reduce(multiplyMatrix, identityMatrix());
}

/** Inverse matrix, or `null` when singular. */
export function invertMatrix(m: Matrix): Matrix | null {
	const det = m.a * m.d - m.b * m.c;

	if (!Number.isFinite(det) || Math.abs(det) < 1e-300) {
		return null;
	}

	return {
		a: m.d / det,
		b: -m.b / det,
		c: -m.c / det,
		d: m.a / det,
		e: (m.c * m.f - m.d * m.e) / det,
		f: (m.b * m.e - m.a * m.f) / det
	};
}
