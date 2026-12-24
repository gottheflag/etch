/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ArcInfo } from "../types.js";
import { arcAt } from "./evaluate.js";

/** Whether two arcs lie on the same ellipse (within `tol`). */
export function sameEllipse(a: ArcInfo, b: ArcInfo, tol: number): boolean {
	if (Math.hypot(a.center.x - b.center.x, a.center.y - b.center.y) > tol) {
		return false;
	}

	// Compare a few points of b against a's implicit equation.
	for (const t of [ 0, 0.5, 1 ]) {
		const p = arcAt(b, t);
		const cr = Math.cos(a.rotation);
		const sr = Math.sin(a.rotation);
		const dx = p.x - a.center.x;
		const dy = p.y - a.center.y;
		const u = (cr * dx + sr * dy) / a.rx;
		const v = (-sr * dx + cr * dy) / a.ry;

		if (Math.abs(Math.hypot(u, v) - 1) * Math.min(a.rx, a.ry) > tol) {
			return false;
		}
	}

	return true;
}
