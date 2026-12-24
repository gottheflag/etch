/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";

export function segmentDistance(p: Vector, a: Vector, b: Vector): number {
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const l2 = dx * dx + dy * dy;

	const t = l2 > 0
		? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2))
		: 0;

	return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}

/**
 * Region moments of a closed polygon: area, centroid and central second moments
 * (per unit area).
 */
export function moments(p: readonly Vector[]) {
	let A = 0;
	let cx = 0;
	let cy = 0;
	let xx = 0;
	let yy = 0;
	let xy = 0;

	for (let i = 0; i < p.length; i++) {
		const a = p[ i ];
		const b = p[ (i + 1) % p.length ];
		const c = a.x * b.y - b.x * a.y;

		A += c;
		cx += (a.x + b.x) * c;
		cy += (a.y + b.y) * c;
		xx += (a.x * a.x + a.x * b.x + b.x * b.x) * c;
		yy += (a.y * a.y + a.y * b.y + b.y * b.y) * c;
		xy += (a.x * b.y + 2 * a.x * a.y + 2 * b.x * b.y + b.x * a.y) * c;
	}

	A /= 2;

	if (A === 0) {
		return null;
	}

	cx /= 6 * A;
	cy /= 6 * A;

	return {
		area: A,
		center: { x: cx, y: cy },
		xx: xx / (12 * A) - cx * cx,
		yy: yy / (12 * A) - cy * cy,
		xy: xy / (24 * A) - cx * cy
	};
}
