/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Primitive } from "../../geometry/recognize/types.js";
import { moments } from "./measure.js";

/**
 * The ellipse with the same area and second moments as the loop, if every point
 * is within `tol` of it.
 */
export function fitEllipse(
	points: readonly Vector[],
	tol: number
): (Primitive & { kind: "ellipse"; }) | null {
	const m = moments(points);

	if (!m) {
		return null;
	}

	// Covariance eigenvalues are a²/4 and b²/4 for an ellipse with semi-axes a,
	// b.
	const tr = m.xx + m.yy;
	const det = m.xx * m.yy - m.xy * m.xy;
	const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
	const l1 = tr / 2 + disc;
	const l2 = tr / 2 - disc;

	if (!(l2 > 0)) {
		return null;
	}

	let rx = 2 * Math.sqrt(l1);
	let ry = 2 * Math.sqrt(l2);
	let rotation = 0.5 * Math.atan2(2 * m.xy, m.xx - m.yy);

	if (Math.abs(rx - ry) <= tol) {
		rx = ry = (rx + ry) / 2;
		rotation = 0;
	}

	const cos = Math.cos(rotation);
	const sin = Math.sin(rotation);

	for (const p of points) {
		const dx = p.x - m.center.x;
		const dy = p.y - m.center.y;
		const u = dx * cos + dy * sin;
		const v = -dx * sin + dy * cos;
		const F = (u * u) / (rx * rx) + (v * v) / (ry * ry) - 1;
		const g = 2 * Math.hypot(u / (rx * rx), v / (ry * ry));

		if (g === 0 || Math.abs(F) / g > tol) {
			return null;
		}
	}

	return {
		kind: "ellipse",
		center: m.center,
		rx,
		ry,
		rotation
	};
}
