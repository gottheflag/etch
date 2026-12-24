/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import { curveLength } from "../../geometry/curve/length.js";
import { tangentAt, pointAt } from "../../geometry/curve/evaluate.js";
import { bounds as pathBounds } from "../../geometry/measure/bounds.js";
import { fillCurves } from "../../geometry/measure/fill-curves.js";
import type { PathInput, Curve, CurvePath } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import { warpPath } from "../warp.js";
import type { BendOptions } from "./options.js";

/** Arc-length lookup along the first contour of a path. */
function spineOf(input: PathInput) {
	const c = toCurvePath(input)[ 0 ];
	const curves: Curve[] = c ? (c.closed ? fillCurves(c) : c.curves) : [];

	if (curves.length === 0) {
		throw new RangeError("bendAlongPath: the spine is empty");
	}

	const N = 64;

	const table: Array<{
		s: number;
		k: number;
		t: number;
	}> = [ { s: 0, k: 0, t: 0 } ];

	let s = 0;

	curves.forEach((cu, k) => {
		for (let i = 1; i <= N; i++) {
			s += curveLength(cu, (i - 1) / N, i / N);
			table.push({ s, k, t: i / N });
		}
	});

	const total = s;

	const frameAt = (d: number): { p: Vector; t: Vector } => {
		if (d <= 0 || d >= total) {
			const end = d <= 0
				? { c: curves[ 0 ], t: 0, over: d }
				: { c: curves[ curves.length - 1 ], t: 1, over: d - total };

			const t = tangentAt(end.c, end.t);
			const p = pointAt(end.c, end.t);

			return {
				p: { x: p.x + t.x * end.over, y: p.y + t.y * end.over },
				t
			};
		}

		let lo = 0;
		let hi = table.length - 1;

		while (hi - lo > 1) {
			const m = (lo + hi) >> 1;

			if (table[ m ].s <= d) {
				lo = m;
			} else {
				hi = m;
			}
		}

		const a = table[ lo ];
		const b = table[ hi ];
		const f = b.s > a.s ? (d - a.s) / (b.s - a.s) : 0;
		const k = b.k;
		const ta = a.k === b.k ? a.t : 0;
		const t = ta + (b.t - ta) * f;

		return {
			p: pointAt(curves[ k ], t),
			t: tangentAt(curves[ k ], t)
		};
	};

	return {
		total,
		frameAt
	};
}

/**
 * Bend a path along another path (the spine): the path's x runs along the
 * spine and its distance from `baseline` becomes the distance from the
 * spine, so text or ornaments follow the curve. Up on screen (smaller y)
 * stays on the spine's left.
 */
export function bendAlongPath(
	input: PathInput,
	spine: PathInput,
	options: BendOptions = {}
): CurvePath {
	const path = toCurvePath(input);
	const b = pathBounds(path);

	if (!b) {
		return [];
	}

	const { total, frameAt } = spineOf(spine);
	const base = options.baseline ?? b.y + b.height / 2;
	const k = options.stretch && b.width > 0 ? total / b.width : 1;
	const off = options.offset ?? 0;

	return warpPath(path, p => {
		const { p: q, t } = frameAt(off + (p.x - b.x) * k);
		const d = p.y - base;

		// Screen convention: the left normal of direction t is (t.y, −t.x);
		// smaller y lands on the left.
		return {
			x: q.x - t.y * d,
			y: q.y + t.x * d
		};
	}, options);
}
