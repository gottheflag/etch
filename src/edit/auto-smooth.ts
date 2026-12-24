/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { PathInput, CurvePath } from "../geometry/types.js";
import type { AutoSmoothOptions } from "./options.js";

import { asCubic } from "./curves.js";
import { addScaled, dist, len, sub, unit } from "../math/vector.js";

/**
 * Set anchor handles automatically for a smooth path through the anchors
 * (Auto Smooth): each handle points along the direction from the previous
 * to the next anchor, with a length proportional to the distance to its
 * neighbour (Catmull–Rom style). End anchors of open contours point at
 * their neighbour.
 */
export function autoSmooth(
	input: PathInput,
	options: AutoSmoothOptions = {}
): CurvePath {
	const k = options.tension ?? 1 / 3;

	const pick = options.anchors
		? new Set(options.anchors.map(([ c, a ]) => `${c}:${a}`))
		: null;

	return toCurvePath(input).map((c, ci) => {
		const curves = (c.closed ? fillCurves(c) : c.curves).map(asCubic);
		const n = curves.length;

		if (n === 0) {
			return c;
		}

		const anchors = curves.map(s => s.p0);

		if (!c.closed) {
			anchors.push(curves[ n - 1 ].p3);
		}

		const m = anchors.length;

		for (let i = 0; i < m; i++) {
			if (pick && !pick.has(`${ci}:${i}`)) {
				continue;
			}

			const prev = c.closed
				? anchors[ (i + m - 1) % m ]
				: anchors[ i - 1 ];

			const next = c.closed ? anchors[ (i + 1) % m ] : anchors[ i + 1 ];
			const p = anchors[ i ];
			const dir = unit(sub(next ?? p, prev ?? p));

			if (len(dir) === 0) {
				continue;
			}

			const before = c.closed ? (i + n - 1) % n : i - 1;
			const after = i < n ? i : -1;

			if (before >= 0 && prev) {
				curves[ before ] = {
					...curves[ before ],
					p2: addScaled(p, dir, -k * dist(p, prev))
				};
			}

			if (after >= 0 && next) {
				curves[ after ] = {
					...curves[ after ],
					p1: addScaled(p, dir, k * dist(p, next))
				};
			}
		}

		return {
			start: curves[ 0 ].p0,
			curves,
			closed: c.closed
		};
	});
}
