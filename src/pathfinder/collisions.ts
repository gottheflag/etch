/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import { bounds } from "../geometry/measure/bounds.js";
import { WindingIndex } from "../geometry/measure/winding.js";
import { pointAt } from "../geometry/curve/evaluate.js";
import { intersections } from "../geometry/intersect/path.js";
import { area } from "../geometry/measure/area.js";
import type { Box } from "../geometry/types.js";
import { operandPath, operandRule } from "./operands.js";
import { unite, intersect } from "./operations/shape-modes.js";
import type { CollisionOptions } from "./options.js";
import type { OperandInput, Collision } from "./types.js";

/**
 * Which of the given shapes collide, pairwise. Boxes prune far pairs, then
 * outline intersections and containment decide; shared areas come from the
 * exact intersection. `"contain"` is reported with the outer shape as `a`.
 */
export function collisions(
	shapes: readonly OperandInput[],
	options: CollisionOptions = {}
): Collision[] {
	const rule = options.fillRule ?? "nonzero";

	const items = shapes.map(s => {
		const path = toCurvePath(operandPath(s)).filter(c => c.curves.length > 0).map(c => ({
			...c,
			curves: fillCurves(c),
			closed: true
		}));

		const box = bounds(path);

		return {
			op: s,
			path,
			box,
			rule: operandRule(s, rule),
			index: path.length ? new WindingIndex(path) : null
		};
	});

	const filled = (k: number, p: { x: number; y: number }) => {
		const it = items[ k ];

		if (!it.index) {
			return false;
		}

		const w = it.index.winding(p);

		return it.rule === "evenodd" ? (w & 1) === 1 : w !== 0;
	};

	const boxesMeet = (p: Box | null, q: Box | null) => !!p
		&& !!q
		&& p.x <= q.x + q.width
		&& q.x <= p.x + p.width
		&& p.y <= q.y + q.height
		&& q.y <= p.y + p.height;

	const inside = (k: number, other: number) => {
		// Every contour of k has a point filled by `other`, and the outlines
		// don't cross: k lies inside.
		const it = items[ k ];

		return it.path.length > 0
			&& it.path.every(c => filled(other, pointAt(c.curves[ 0 ], 0.5)));
	};

	const out: Collision[] = [];

	for (let i = 0; i < items.length; i++) {
		for (let j = i + 1; j < items.length; j++) {
			if (!boxesMeet(items[ i ].box, items[ j ].box)) {
				continue;
			}

			const hits = intersections(items[ i ].path, items[ j ].path);

			if (hits.length === 0) {
				if (inside(j, i)) {
					out.push({
						a: i,
						b: j,
						kind: "contain",
						area: Math.abs(area(unite([ items[ j ].op ], options)))
					});
				} else if (inside(i, j)) {
					out.push({
						a: j,
						b: i,
						kind: "contain",
						area: Math.abs(area(unite([ items[ i ].op ], options)))
					});
				}

				continue;
			}

			const shared = Math.abs(area(intersect(
				[ items[ i ].op, items[ j ].op ],
				options
			)));

			const scale = Math.max(
				items[ i ].box!.width,
				items[ i ].box!.height,
				items[ j ].box!.width,
				items[ j ].box!.height
			);

			// Shared area below what a hairline along the contact would cover
			// counts as touching.
			const eps = (options.tolerance ?? scale * 1e-9) * scale;

			if (shared > eps) {
				out.push({ a: i, b: j, kind: "overlap", area: shared });
			} else if (options.touching !== false) {
				out.push({ a: i, b: j, kind: "touch", area: 0 });
			}
		}
	}

	return out;
}
