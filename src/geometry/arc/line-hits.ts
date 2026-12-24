/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { ArcInfo } from "../types.js";

/**
 * Parameters on an arc where it meets the line through `p` with direction
 * `d` (the infinite line), with the line parameter `s` (`p + s · d`).
 * Exact: a quadratic in the ellipse's unit-circle frame.
 */
export function arcLineHits(
	a: ArcInfo,
	p: Vector,
	d: Vector
): Array<{ t: number; s: number; tangent: boolean }> {
	const cr = Math.cos(a.rotation);
	const sr = Math.sin(a.rotation);

	// To the unit-circle frame: q = diag(1/rx, 1/ry) · R(−rotation) · (x −
	// center).
	const to = (x: number, y: number): Vector => ({
		x: (cr * x + sr * y) / a.rx,
		y: (-sr * x + cr * y) / a.ry
	});

	const q = to(p.x - a.center.x, p.y - a.center.y);
	const e = to(d.x, d.y);
	const A = e.x * e.x + e.y * e.y;
	const B = 2 * (q.x * e.x + q.y * e.y);
	const C = q.x * q.x + q.y * q.y - 1;

	if (A === 0) {
		return [];
	}

	const disc = B * B - 4 * A * C;
	const out: Array<{ t: number; s: number; tangent: boolean }> = [];
	const scale = Math.max(1, B * B, Math.abs(4 * A * C));

	const push = (s: number, tangent: boolean) => {
		const x = q.x + s * e.x;
		const y = q.y + s * e.y;
		const th = Math.atan2(y, x);
		let t = (th - a.start) / a.sweep;
		const period = (2 * Math.PI) / Math.abs(a.sweep);

		t -= Math.floor(t / period) * period;

		// Snap to the ends.
		if (Math.abs(t - period) < 1e-12 * period) {
			t = 0;
		}

		if (t <= 1 + 1e-12) {
			out.push({ t: Math.min(1, t), s, tangent });
		}
	};

	if (disc < -1e-14 * scale) {
		return out;
	}

	if (disc <= 1e-14 * scale) {
		push(-B / (2 * A), true);

		return out;
	}

	const r = Math.sqrt(disc);
	// Numerically stable roots.
	const k = -(B + Math.sign(B || 1) * r) / 2;

	push(k / A, false);
	push(C / k, false);

	return out;
}
