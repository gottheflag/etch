/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { curveLength } from "../geometry/curve/length.js";
import { tangentAt } from "../geometry/curve/evaluate.js";
import { deviation } from "../geometry/deviation.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { PathInput, CurvePath, Curve } from "../geometry/types.js";
import { cleanPath } from "./clean.js";
import { fitCurve } from "./fit/curve.js";
import type { FairOptions } from "./options.js";
import { resample } from "./resample.js";

import { addScaled, dist, len, sub } from "../math/vector.js";

/**
 * Even out the curvature of a path (Curve Fairing): the path is sampled,
 * the samples are smoothed without shrinking (corners and open ends fixed,
 * every sample kept within `tolerance` of where it was), and the curves are
 * fitted again. Wobbles and bumps in the curvature are removed; corners,
 * straight runs and the overall shape stay.
 */
export function fair(input: PathInput, options: FairOptions = {}): CurvePath {
	const path = toCurvePath(input);
	let size = 0;

	for (const c of path) {
		for (const s of c.curves) {
			size = Math.max(size, dist(s.p0, s.p3));
		}
	}

	const tol = options.tolerance ?? Math.max(size, 1e-9) / 500;
	const strength = Math.min(1, Math.max(0, options.strength ?? 0.5));
	const cosC = Math.cos(((options.cornerAngle ?? 45) * Math.PI) / 180);

	return cleanPath(path.map(c => {
		const curves = (c.closed
			? fillCurves(c)
			: c.curves).filter(s => curveLength(s) > 0);

		const n = curves.length;

		if (n === 0) {
			return c;
		}

		// Runs of curves between corners (tangent breaks at anchors).
		const corner = (i: number) => {
			const a = tangentAt(curves[ (i + n - 1) % n ], 1);
			const b = tangentAt(curves[ i ], 0);

			return a.x * b.x + a.y * b.y < cosC;
		};

		const breaks: number[] = [];

		for (let i = 0; i < n; i++) {
			if (!c.closed ? i === 0 || corner(i) : corner(i)) {
				breaks.push(i);
			}
		}

		const runs: Curve[][] = [];

		if (breaks.length === 0) {
			runs.push(curves);
		} else {
			for (let k = 0; k < breaks.length; k++) {
				const a = breaks[ k ];

				const b = k + 1 < breaks.length
					? breaks[ k + 1 ]
					: (c.closed ? breaks[ 0 ] + n : n);

				const run: Curve[] = [];

				for (let i = a; i < b; i++) {
					run.push(curves[ i % n ]);
				}

				runs.push(run);
			}
		}

		const loop = c.closed && breaks.length === 0;
		const out: Curve[] = [];

		for (const run of runs) {
			if (run.every(s => s.line) && run.length === 1) {
				out.push(run[ 0 ]);
				continue;
			}

			const total = run.reduce((t, s) => t + curveLength(s), 0);

			const samples = resample(
				[ { start: run[ 0 ].p0, curves: run, closed: loop } ],
				{ spacing: Math.max(total / 300, tol * 2) }
			)[ 0 ];

			const orig = samples.map(q => ({ x: q.x, y: q.y }));

			if (!loop) {
				orig.push({ ...run[ run.length - 1 ].p3 });
			}

			orig[ 0 ] = { ...run[ 0 ].p0 };

			const m = orig.length;
			let pts = orig.map(q => ({ ...q }));

			for (let k = 0; k < Math.round(strength * 40) * 2; k++) {
				const f = k % 2 === 0 ? 0.5 : -0.53;
				const next = pts.map(q => ({ ...q }));

				for (let i = 0; i < m; i++) {
					if (!loop && (i === 0 || i === m - 1)) {
						continue;
					}

					const a = pts[ (i + m - 1) % m ];
					const b = pts[ (i + 1) % m ];

					let q = addScaled(
						pts[ i ],
						sub(
							{ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
							pts[ i ]
						),
						f
					);

					// Stay within half the tolerance of where the sample was.
					const d = sub(q, orig[ i ]);
					const l = len(d);

					if (l > tol * 0.5) {
						q = addScaled(orig[ i ], d, (tol * 0.5) / l);
					}

					next[ i ] = q;
				}

				pts = next;
			}

			const fitted = fitCurve(
				loop ? [ ...pts, pts[ 0 ] ] : pts,
				{ tolerance: tol * 0.5, cornerAngle: 180, closed: loop }
			).curves;

			// End points of runs are the corners: keep them exactly.
			if (!loop) {
				fitted[ 0 ] = {
					...fitted[ 0 ],
					p0: run[ 0 ].p0
				};
				fitted[ fitted.length - 1 ] = {
					...fitted[ fitted.length - 1 ],
					p3: run[ run.length - 1 ].p3
				};
			}

			const ok = deviation(
				[ { start: fitted[ 0 ].p0, curves: fitted, closed: false } ],
				[ { start: run[ 0 ].p0, curves: run, closed: false } ]
			).max <= tol;

			out.push(...(ok && fitted.length <= run.length * 4 ? fitted : run));
		}

		for (let i = 1; i < out.length; i++) {
			out[ i ] = {
				...out[ i ],
				p0: out[ i - 1 ].p3
			};
		}

		if (c.closed) {
			out[ out.length - 1 ] = {
				...out[ out.length - 1 ],
				p3: out[ 0 ].p0
			};
		}

		return {
			start: out[ 0 ].p0,
			curves: out,
			closed: c.closed
		};
	}));
}
