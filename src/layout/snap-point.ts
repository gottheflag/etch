/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { nearestPoint } from "../geometry/measure/nearest.js";
import type { Vector } from "../types.js";
import { snapToGrid } from "./snap-grid.js";
import type { SnapOptions } from "./options.js";
import type { SnapKind, SnapTarget, SnapResult } from "./types.js";

const DEFAULT_PRIORITY: SnapKind[] = [
	"anchor",
	"intersection",
	"center",
	"midpoint",
	"bounds",
	"path",
	"grid"
];

/**
 * Snap a point to the best target within `radius`: nearest by distance,
 * with ties (within 25 % of the radius) broken by kind priority. Returns
 * `null` when nothing is in range.
 */
export function snapPoint(
	p: Vector,
	targets: readonly SnapTarget[],
	options: SnapOptions = {}
): SnapResult | null {
	const radius = options.radius ?? 8;
	const priority = options.priority ?? DEFAULT_PRIORITY;
	const cands: SnapResult[] = [];

	for (const t of targets) {
		const d = Math.hypot(t.point.x - p.x, t.point.y - p.y);

		if (d <= radius) {
			cands.push({
				point: t.point,
				kind: t.kind,
				distance: d,
				target: t
			});
		}
	}

	for (const path of options.paths ?? []) {
		const n = nearestPoint(path, p);

		if (n && n.distance <= radius) {
			cands.push({ point: n.point, kind: "path", distance: n.distance });
		}
	}

	if (options.grid && options.grid.size > 0) {
		const g = snapToGrid(p, options.grid.size, options.grid.origin);
		const d = Math.hypot(g.x - p.x, g.y - p.y);

		if (d <= radius) {
			cands.push({ point: g, kind: "grid", distance: d });
		}
	}

	if (cands.length === 0) {
		return null;
	}

	const slack = radius * 0.25;

	const rank = (k: SnapKind) => {
		const i = priority.indexOf(k);

		return i < 0 ? priority.length : i;
	};

	cands.sort((a, b) => (Math.abs(a.distance - b.distance) <= slack ? rank(a.kind) - rank(b.kind) : 0)
		|| a.distance - b.distance);

	return cands[ 0 ];
}
