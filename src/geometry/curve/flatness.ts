/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Curve } from "../types.js";
import { pointAt } from "./evaluate.js";

/** Whether the control points of `c` lie within `tol` of its chord. */
export function isFlat(c: Curve, tol: number): boolean {
	if (c.line) {
		return true;
	}

	if (c.arc) {
		// Sagitta of the arc against its chord.
		const m = pointAt(c, 0.5);
		const dx = c.p3.x - c.p0.x;
		const dy = c.p3.y - c.p0.y;
		const l = Math.hypot(dx, dy);

		const sag = l > 0
			? Math.abs((m.x - c.p0.x) * dy - (m.y - c.p0.y) * dx) / l
			: Math.hypot(m.x - c.p0.x, m.y - c.p0.y);

		return sag <= tol;
	}

	const dx = c.p3.x - c.p0.x;
	const dy = c.p3.y - c.p0.y;
	const l2 = dx * dx + dy * dy;

	const distTo = (p: Vector) => {
		if (l2 === 0) {
			return Math.hypot(p.x - c.p0.x, p.y - c.p0.y);
		}

		const t = ((p.x - c.p0.x) * dx + (p.y - c.p0.y) * dy) / l2;

		if (t < 0) {
			return Math.hypot(p.x - c.p0.x, p.y - c.p0.y);
		}

		if (t > 1) {
			return Math.hypot(p.x - c.p3.x, p.y - c.p3.y);
		}

		return Math.abs((p.x - c.p0.x) * dy - (p.y - c.p0.y) * dx) / Math.sqrt(l2);
	};

	return distTo(c.p1) <= tol && distTo(c.p2) <= tol;
}

/** Whether a cubic is geometrically a straight segment (within `tol`). */
export function isStraight(c: Curve, tol = 1e-9): boolean {
	if (c.line) {
		return true;
	}

	const s = Math.max(
		1,
		Math.abs(c.p0.x)
			+ Math.abs(c.p0.y)
			+ Math.abs(c.p3.x)
			+ Math.abs(c.p3.y)
	);

	return isFlat(c, tol * s);
}
