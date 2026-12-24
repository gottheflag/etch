/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Curve, CurvePath } from "../types.js";

/** Deep copy of a curve. */
export function cloneCurve(c: Curve): Curve {
	const out: Curve = {
		p0: { ...c.p0 },
		p1: { ...c.p1 },
		p2: { ...c.p2 },
		p3: { ...c.p3 }
	};

	if (c.line) {
		out.line = true;
	}

	if (c.arc) {
		out.arc = {
			...c.arc,
			center: { ...c.arc.center }
		};
	}

	return out;
}

/** Deep copy of a path. */
export function clonePath(path: CurvePath): CurvePath {
	return path.map(c => ({
		start: { ...c.start },
		curves: c.curves.map(cloneCurve),
		closed: c.closed
	}));
}
