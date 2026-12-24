/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { composeMatrices } from "./compose.js";
import { DEG, translation, rotation, skewing, scaling } from "./create.js";
import type { Matrix, MatrixParts } from "./types.js";

/**
 * Decompose into translate · rotate · skewX · scale (the order used by
 * {@link composeParts}). Useful for transform handles in an editor.
 */
export function decomposeMatrix(m: Matrix): MatrixParts {
	const det = m.a * m.d - m.b * m.c;
	let sx = Math.hypot(m.a, m.b);

	if (sx === 0) {
		return {
			translateX: m.e,
			translateY: m.f,
			rotation: 0,
			scaleX: 0,
			scaleY: Math.hypot(m.c, m.d),
			skewX: 0
		};
	}

	// [a c; b d] = R(θ) · [sx, tan(k)·sy; 0, sy]. A mirror is carried by sx <
	// 0.
	let rot = Math.atan2(m.b, m.a);

	if (det < 0) {
		sx = -sx;
		rot = Math.atan2(-m.b, -m.a);
	}

	const cos = Math.cos(rot);
	const sin = Math.sin(rot);
	const sy = -sin * m.c + cos * m.d;
	const skew = sy !== 0 ? Math.atan((cos * m.c + sin * m.d) / sy) : 0;

	return {
		translateX: m.e,
		translateY: m.f,
		rotation: rot / DEG,
		scaleX: sx,
		scaleY: sy,
		skewX: skew / DEG
	};
}

/** Inverse of {@link decomposeMatrix}. */
export function composeParts(p: MatrixParts): Matrix {
	return composeMatrices(
		translation(p.translateX, p.translateY),
		rotation(p.rotation),
		skewing(p.skewX, 0),
		scaling(p.scaleX, p.scaleY)
	);
}
