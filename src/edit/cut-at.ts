/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { splitCurve } from "../geometry/curve/split.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { PathInput, CurvePath, Curve } from "../geometry/types.js";
import type { PathLocation } from "../geometry/types.js";

/**
 * Cut contours at the given locations (Scissors / Knife on an outline).
 * A closed contour cut at `k` locations becomes `k` open contours; an open
 * contour becomes `k + 1`. Uncut contours are returned unchanged.
 */
export function cutAt(
	input: PathInput,
	locations: readonly PathLocation[]
): CurvePath {
	const path = toCurvePath(input);
	const out: CurvePath = [];

	path.forEach((c, ci) => {
		const here = locations.filter(l => l.contour === ci)
			.map(l => (l.t >= 1 && l.curve + 1 < c.curves.length
				? { ...l, curve: l.curve + 1, t: 0 }
				: l))
			.sort((a, b) => a.curve - b.curve || a.t - b.t);

		if (here.length === 0) {
			out.push(c);

			return;
		}

		// Split curves at the cut parameters, remembering which joints are
		// cuts.
		const curves: Curve[] = [];
		const cutBefore = new Set<number>();

		c.curves.forEach((s, i) => {
			const ts = here.filter(l => l.curve === i).map(l => l.t);
			let prev = 0;
			let rest = s;

			for (const t of ts) {
				if (t <= 1e-12) {
					cutBefore.add(curves.length);
					continue;
				}

				if (t >= 1 - 1e-12) {
					continue;
				}

				const local = (t - prev) / (1 - prev);
				const [ a, b ] = splitCurve(rest, local);

				curves.push(a);
				cutBefore.add(curves.length);
				rest = b;
				prev = t;
			}

			curves.push(rest);

			if (ts.some(t => t >= 1 - 1e-12)) {
				cutBefore.add(curves.length);
			}
		});

		const all = c.closed
			? fillCurves({ start: c.start, curves, closed: true })
			: curves;

		const n = all.length;

		const cuts = [
			...cutBefore
		].map(i => i % Math.max(1, n)).sort((a, b) => a - b);

		if (!c.closed) {
			const bounds = [ 0, ...cuts.filter(i => i > 0 && i < n), n ];

			for (let k = 0; k + 1 < bounds.length; k++) {
				const part = all.slice(bounds[ k ], bounds[ k + 1 ]);

				if (part.length) {
					out.push({
						start: part[ 0 ].p0,
						curves: part,
						closed: false
					});
				}
			}

			return;
		}

		const uniq = [ ...new Set(cuts) ];

		for (let k = 0; k < uniq.length; k++) {
			const from = uniq[ k ];
			const to = uniq[ (k + 1) % uniq.length ];

			const part = from < to
				? all.slice(from, to)
				: [ ...all.slice(from), ...all.slice(0, to) ];

			if (part.length) {
				out.push({ start: part[ 0 ].p0, curves: part, closed: false });
			}
		}
	});

	return out;
}
