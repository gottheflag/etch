/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ContinuityLevel, Curve, Joint, PathInput } from "./types.js";
import { toCurvePath } from "./convert/to-curve-path.js";
import { curvatureAt, tangentAt } from "./curve/evaluate.js";
import { fillCurves } from "./measure/fill-curves.js";
import type { ContinuityOptions } from "./options.js";

/**
 * Continuity at every anchor where two curves meet (and at the start of
 * closed contours): G0 (connected), G1 (same tangent direction) or G2 (same
 * curvature too).
 */
export function continuity(
	input: PathInput,
	options: ContinuityOptions = {}
): Joint[] {
	const maxAngle = options.angle ?? 0.01;
	const maxCurv = options.curvature ?? 1e-3;
	const out: Joint[] = [];

	toCurvePath(input).forEach((c, ci) => {
		const curves = c.closed ? fillCurves(c) : c.curves;
		const n = curves.length;

		const joint = (before: Curve, after: Curve, anchor: number) => {
			const a = tangentAt(before, 1);
			const b = tangentAt(after, 0);

			const angle = Math.abs(Math.atan2(
				a.x * b.y - a.y * b.x,
				a.x * b.x + a.y * b.y
			)) * 180 / Math.PI;

			const k0 = curvatureAt(before, 1);
			const k1 = curvatureAt(after, 0);
			let level: ContinuityLevel = 0;

			if (angle <= maxAngle) {
				level = 1;

				if (Math.abs(k0 - k1) <= maxCurv * Math.max(Math.abs(k0), Math.abs(k1), 1e-300)
					|| (k0 === 0 && k1 === 0)) {
					level = 2;
				}
			}

			out.push({
				contour: ci,
				anchor,
				point: { ...after.p0 },
				level,
				angle,
				curvature: [ k0, k1 ]
			});
		};

		for (let i = 1; i < n; i++) {
			joint(curves[ i - 1 ], curves[ i ], i);
		}

		if (c.closed && n > 1) {
			joint(curves[ n - 1 ], curves[ 0 ], 0);
		}
	});

	return out;
}
