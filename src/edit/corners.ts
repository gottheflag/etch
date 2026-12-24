/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { arcCurves, arcCurve, MAX_ARC_SWEEP } from "../geometry/arc/curves.js";
import { lineCurve } from "../geometry/convert/make.js";
import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import {
	curveLength,
	curveParamAtLength
} from "../geometry/curve/length.js";
import { subCurve } from "../geometry/curve/split.js";
import { tangentAt } from "../geometry/curve/evaluate.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { PathInput, CurvePath, Curve } from "../geometry/types.js";
import type { Vector } from "../types.js";
import type { CornerOptions } from "./options.js";
import type { CornerKind } from "./types.js";

import { addScaled, dist, sub } from "../math/vector.js";

/**
 * Fillet, chamfer or invert the corners of a path (Advanced Fillet &
 * Chamfer). Distances are measured along the path on each side, so they
 * work next to curves too; a cut never takes more than half of a
 * neighbouring curve. Fillets between straight segments and inverted
 * corners are exact circular arcs.
 */
export function shapeCorners(
	input: PathInput,
	options: CornerOptions
): CurvePath {
	const kind = options.kind ?? "round";
	const cosMin = Math.cos(((options.minAngle ?? 1) * Math.PI) / 180);

	return toCurvePath(input).map((c, ci) => {
		const curves = c.closed ? fillCurves(c) : c.curves.slice();
		const n = curves.length;

		if (n < 2) {
			return c;
		}

		const lengths = curves.map(s => curveLength(s));
		const cutStart = new Array<number>(n).fill(0);
		const cutEnd = new Array<number>(n).fill(0);

		const corners: Array<{
			i: number;
			a: number;
			b: number;
		} | null> = new Array(n).fill(null);

		for (let i = c.closed ? 0 : 1; i < n; i++) {
			const before = (i + n - 1) % n;
			const ta = tangentAt(curves[ before ], 1);
			const tb = tangentAt(curves[ i ], 0);

			if (ta.x * tb.x + ta.y * tb.y >= cosMin) {
				continue;
			}

			const raw = typeof options.size === "function"
				? options.size(ci, i)
				: options.size;

			const [ da, db ] = typeof raw === "number" ? [ raw, raw ] : raw;

			if (!(da > 0) || !(db > 0)) {
				continue;
			}

			const a = Math.min(da, lengths[ before ] / 2);
			const b = Math.min(db, lengths[ i ] / 2);

			cutEnd[ before ] = a;
			cutStart[ i ] = b;
			corners[ i ] = {
				i,
				a,
				b
			};
		}

		const trimmed = curves.map((s, i) => {
			const t0 = cutStart[ i ] > 0
				? curveParamAtLength(s, cutStart[ i ])
				: 0;
			const t1 = cutEnd[ i ] > 0
				? curveParamAtLength(s, lengths[ i ] - cutEnd[ i ])
				: 1;

			return t0 === 0 && t1 === 1 ? s : subCurve(s, t0, t1);
		});

		const out: Curve[] = [];

		for (let i = 0; i < n; i++) {
			const k = corners[ i ];

			if (k) {
				const prev = trimmed[ (i + n - 1) % n ];
				const next = trimmed[ i ];
				const A = prev.p3;
				const B = next.p0;
				const V = curves[ i ].p0;
				const ta = tangentAt(prev, 1);
				const tb = tangentAt(next, 0);

				const piece = cornerPiece(
					kind,
					A,
					B,
					V,
					ta,
					tb,
					curves[ (i + n - 1) % n ].line === true
						&& curves[ i ].line === true
						&& Math.abs(k.a - k.b) < 1e-12
				);

				out.push(...piece);
			}

			out.push(trimmed[ i ]);
		}

		// A corner at anchor 0 of a closed contour comes first, so the contour
		// still closes.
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
	});
}

function cornerPiece(
	kind: CornerKind,
	A: Vector,
	B: Vector,
	V: Vector,
	ta: Vector,
	tb: Vector,
	exactFillet: boolean
): Curve[] {
	if (kind === "chamfer") {
		return [ lineCurve(A, B) ];
	}

	if (kind === "inverted") {
		// Concave arc centred on the corner through both cut points.
		const r = (dist(V, A) + dist(V, B)) / 2;
		const a0 = Math.atan2(A.y - V.y, A.x - V.x);
		const a1 = Math.atan2(B.y - V.y, B.x - V.x);
		let sweep = a1 - a0;

		while (sweep > Math.PI) {
			sweep -= 2 * Math.PI;
		}

		while (sweep < -Math.PI) {
			sweep += 2 * Math.PI;
		}

		const arcs = arcCurves({
			center: V,
			rx: r,
			ry: r,
			rotation: 0,
			start: a0,
			sweep
		});

		arcs[ 0 ] = {
			...arcs[ 0 ],
			p0: A
		};
		arcs[ arcs.length - 1 ] = {
			...arcs[ arcs.length - 1 ],
			p3: B
		};

		return arcs;
	}

	// Round: tangent to both sides at the cut points.
	const cross = ta.x * tb.y - ta.y * tb.x;

	if (exactFillet && Math.abs(cross) > 1e-12) {
		// Equal cuts on straight sides: the circle tangent at both points is
		// exact.
		const na = {
			x: -ta.y,
			y: ta.x
		};

		const s = Math.sign(cross);

		const theta = Math.acos(Math.max(
			-1,
			Math.min(1, ta.x * tb.x + ta.y * tb.y)
		));

		const r = dist(V, A) / Math.tan(theta / 2);
		const center = addScaled(A, na, s * r);
		const a0 = Math.atan2(A.y - center.y, A.x - center.x);

		const arc = arcCurve(
			{ center, rx: r, ry: r, rotation: 0, start: a0, sweep: s * theta },
			A,
			B
		);

		if (Math.abs(theta) <= MAX_ARC_SWEEP + 1e-12) {
			return [ arc ];
		}

		return arcCurves({ center, rx: r, ry: r, rotation: 0, start: a0, sweep: s * theta }).map((p, i, all) => ({
			...p,
			p0: i === 0 ? A : p.p0,
			p3: i === all.length - 1 ? B : p.p3
		}));
	}

	// Otherwise a cubic tangent at both cut points, handles meeting the corner
	// proportionally.
	const k = 0.5523;

	return [
		{
			p0: A,
			p1: addScaled(A, sub(V, A), k),
			p2: addScaled(B, sub(V, B), k),
			p3: B
		}
	];
}
