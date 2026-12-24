/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { curveLength } from "../geometry/curve/length.js";
import { tangentAt, pointAt } from "../geometry/curve/evaluate.js";
import { deviation } from "../geometry/deviation.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { PathInput, CurvePath, Curve } from "../geometry/types.js";
import type { Vector } from "../types.js";
import { cleanPath } from "./clean.js";
import { fitWithTangents } from "./fit/tangents.js";
import type { SimplifyOptions } from "./options.js";

/**
 * Reduce the number of anchors while staying within `tolerance` of the
 * original (Simplify). Corners sharper than `cornerAngle` are preserved,
 * arcs stay arcs, contours (holes included) are never dropped or merged,
 * and every refitted run is checked against the original: a run whose
 * refit strays further than `tolerance` is kept as it was.
 */
export function simplify(
	input: PathInput,
	options: SimplifyOptions = {}
): CurvePath {
	const tolerance = options.tolerance ?? 0.5;

	const cornerAngle = options.preserveCorners === false
		? 180
		: options.cornerAngle ?? 45;

	const keepArcs = options.preserveArcs ?? true;
	const cos = Math.cos((cornerAngle * Math.PI) / 180);

	// Lossless cleanup first: collinear lines, split curves, zero-length
	// pieces.
	return cleanPath(input).map(c => {
		const curves = c.closed ? fillCurves(c) : c.curves;

		if (curves.length < 2) {
			return c;
		}

		// Split the contour into runs at corner anchors and around arcs, then
		// refit each run.
		const n = curves.length;

		const fixed = (s: Curve | undefined) => s !== undefined
			&& keepArcs
			&& s.arc !== undefined;

		const isBreak = (i: number) => {
			const before = i > 0
				? curves[ i - 1 ]
				: c.closed ? curves[ n - 1 ] : undefined;

			const after = i < n ? curves[ i ] : undefined;

			if (!before || !after) {
				return true;
			}

			if (fixed(before) !== fixed(after)) {
				return true;
			}

			const a = tangentAt(before, 1);
			const b = tangentAt(after, 0);

			return a.x * b.x + a.y * b.y < cos;
		};

		const breaks: number[] = [];

		for (let i = 0; i < n; i++) {
			if (isBreak(i)) {
				breaks.push(i);
			}
		}

		const out: Curve[] = [];
		const runs: Curve[][] = [];

		if (breaks.length === 0) {
			runs.push(curves);
		} else {
			for (let k = 0; k < breaks.length; k++) {
				const from = breaks[ k ];

				const to = k + 1 < breaks.length
					? breaks[ k + 1 ]
					: (c.closed ? breaks[ 0 ] + n : n);

				const run: Curve[] = [];

				for (let i = from; i < to; i++) {
					run.push(curves[ i % n ]);
				}

				if (run.length) {
					runs.push(run);
				}
			}

			if (!c.closed && breaks[ 0 ] > 0) {
				runs.unshift(curves.slice(0, breaks[ 0 ]));
			}
		}

		for (const run of runs) {
			if (run.length === 1 || fixed(run[ 0 ])) {
				out.push(...run);
				continue;
			}

			const pts: Vector[] = [ run[ 0 ].p0 ];

			for (const s of run) {
				const k = s.line
					? 1
					: Math.max(
						4,
						Math.ceil(curveLength(s) / Math.max(
							tolerance,
							1e-9
						) / 2)
					);

				for (let j = 1; j <= Math.min(k, 64); j++) {
					pts.push(pointAt(s, j / Math.min(k, 64)));
				}
			}

			// Keep the end tangents of the run so neighbouring runs still meet
			// as before.
			const fitted = fitRun(
				pts,
				tangentAt(run[ 0 ], 0),
				tangentAt(run[ run.length - 1 ], 1),
				tolerance
			);

			const ok = fitted.length < run.length && deviation(
				[ { start: run[ 0 ].p0, curves: run, closed: false } ],
				[ { start: fitted[ 0 ].p0, curves: fitted, closed: false } ],
				{ step: Math.max(tolerance / 2, 1e-9) }
			).max <= tolerance;

			out.push(...(ok ? fitted : run));
		}

		for (let i = 1; i < out.length; i++) {
			out[ i ] = {
				...out[ i ],
				p0: out[ i - 1 ].p3
			};
		}

		return {
			start: out[ 0 ].p0,
			curves: out,
			closed: c.closed
		};
	});
}

function fitRun(
	pts: Vector[],
	t0: Vector,
	t1: Vector,
	tolerance: number
): Curve[] {
	return fitWithTangents(pts, t0, { x: -t1.x, y: -t1.y }, tolerance);
}
