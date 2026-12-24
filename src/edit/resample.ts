/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import {
	curveLength,
	curveParamAtLength
} from "../geometry/curve/length.js";
import {
	pointAt,
	tangentAt
} from "../geometry/curve/evaluate.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { PathInput } from "../geometry/types.js";
import type { ResampleOptions } from "./options.js";
import { subdivide } from "./subdivide.js";
import type { Sample } from "./types.js";

/**
 * Samples along each contour (Path Resampling): evenly spaced by arc
 * length (`spacing` or `count`), or denser where the path bends
 * (`tolerance`). Closed contours do not repeat their first sample.
 */
export function resample(
	input: PathInput,
	options: ResampleOptions
): Sample[][] {
	return toCurvePath(input).map(c => {
		const curves = (c.closed
			? fillCurves(c)
			: c.curves).filter(s => curveLength(s) > 0);

		const lengths = curves.map(s => curveLength(s));
		const total = lengths.reduce((a, b) => a + b, 0);

		if (total === 0) {
			return [];
		}

		const out: Sample[] = [];

		const at = (d: number): Sample => {
			let i = 0;
			let rest = d;

			while (i < curves.length - 1 && rest > lengths[ i ]) {
				rest -= lengths[ i ];
				i++;
			}

			const t = curveParamAtLength(
				curves[ i ],
				Math.min(rest, lengths[ i ])
			);

			const p = pointAt(curves[ i ], t);

			return {
				x: p.x,
				y: p.y,
				tangent: tangentAt(curves[ i ], t),
				distance: d
			};
		};

		if (options.tolerance !== undefined) {
			// Adaptive: flatten each curve to the tolerance and keep the break
			// points.
			let acc = 0;

			const flat = subdivide(
				[ { start: curves[ 0 ].p0, curves, closed: false } ],
				{ tolerance: options.tolerance, maxAngle: 180 }
			)[ 0 ].curves;

			for (const s of flat) {
				out.push({
					x: s.p0.x,
					y: s.p0.y,
					tangent: tangentAt(s, 0),
					distance: acc
				});
				acc += curveLength(s);
			}

			if (!c.closed) {
				const last = flat[ flat.length - 1 ];

				out.push({
					x: last.p3.x,
					y: last.p3.y,
					tangent: tangentAt(last, 1),
					distance: total
				});
			}

			return out;
		}

		const n = options.count
			?? Math.max(
				1,
				Math.round(total / Math.max(
					options.spacing ?? total / 16,
					1e-12
				))
			);

		const steps = c.closed
			? n
			: Math.max(1, n - (options.count !== undefined ? 1 : 0));

		const step = total / steps;
		const count = c.closed ? steps : steps + 1;

		for (let i = 0; i < count; i++) {
			out.push(at(Math.min(total, i * step)));
		}

		return out;
	});
}
