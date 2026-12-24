/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../geometry/convert/make.js";
import { tangentAt, curvatureAt } from "../geometry/curve/evaluate.js";
import type { CurveContour, Curve } from "../geometry/types.js";
import type { JoinOptions } from "./options.js";

import { addScaled, dist } from "../math/vector.js";

/**
 * Join the end of `a` to the start of `b` with a bridge curve that meets
 * both with the chosen continuity (Advanced Join). Ends that already touch
 * are merged into one anchor.
 */
export function joinSmooth(
	a: CurveContour,
	b: CurveContour,
	options: JoinOptions = {}
): CurveContour {
	const ca = a.curves;
	const cb = b.curves;

	if (ca.length === 0) {
		return {
			...b,
			closed: false
		};
	}

	if (cb.length === 0) {
		return {
			...a,
			closed: false
		};
	}

	const P = ca[ ca.length - 1 ].p3;
	const Q = cb[ 0 ].p0;
	const gap = dist(P, Q);

	if (gap === 0) {
		return {
			start: a.start,
			curves: [ ...ca, ...cb ],
			closed: false
		};
	}

	const mode = options.continuity ?? "g1";
	let bridge: Curve;

	if (mode === "g0") {
		bridge = lineCurve(P, Q);
	} else {
		const tp = tangentAt(ca[ ca.length - 1 ], 1);
		const tq = tangentAt(cb[ 0 ], 0);
		let h0 = (options.tension ?? 1 / 3) * gap;
		let h1 = h0;

		if (mode === "g2") {
			// Handle lengths so the bridge's end curvatures match the
			// neighbours: κ = (2/3)·m/h² with m fixed by the other handle; a
			// few fixed-point steps.
			const kp = curvatureAt(ca[ ca.length - 1 ], 1);
			const kq = curvatureAt(cb[ 0 ], 0);

			for (let i = 0; i < 20; i++) {
				const p2 = addScaled(Q, tq, -h1);
				const p1 = addScaled(P, tp, h0);
				const m0 = tp.x * (p2.y - P.y) - tp.y * (p2.x - P.x);
				const m1 = (Q.x - p1.x) * tq.y - (Q.y - p1.y) * tq.x;

				const n0 = kp !== 0 && m0 / kp > 0
					? Math.sqrt((2 / 3) * m0 / kp)
					: h0;
				const n1 = kq !== 0 && m1 / kq > 0
					? Math.sqrt((2 / 3) * m1 / kq)
					: h1;

				h0 = Math.min(gap, Math.max(gap * 0.05, n0));
				h1 = Math.min(gap, Math.max(gap * 0.05, n1));
			}
		}

		bridge = {
			p0: P,
			p1: addScaled(P, tp, h0),
			p2: addScaled(Q, tq, -h1),
			p3: Q
		};
	}

	return {
		start: a.start,
		curves: [ ...ca, bridge, ...cb ],
		closed: false
	};
}
