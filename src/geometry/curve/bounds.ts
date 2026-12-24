/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Curve, Box } from "../types.js";
import { pointAt } from "./evaluate.js";
import { extrema } from "./extrema.js";

/** Tight axis-aligned bounding box of the curve. */
export function curveBounds(c: Curve): Box {
	let minX = Math.min(c.p0.x, c.p3.x);
	let maxX = Math.max(c.p0.x, c.p3.x);
	let minY = Math.min(c.p0.y, c.p3.y);
	let maxY = Math.max(c.p0.y, c.p3.y);

	for (const t of extrema(c)) {
		const p = pointAt(c, t);

		minX = Math.min(minX, p.x);
		maxX = Math.max(maxX, p.x);
		minY = Math.min(minY, p.y);
		maxY = Math.max(maxY, p.y);
	}

	return {
		x: minX,
		y: minY,
		width: maxX - minX,
		height: maxY - minY
	};
}

/** Bounding box of the control polygon (contains the curve). */
export function curveControlBounds(c: Curve): Box {
	if (c.arc) {
		return curveBounds(c);
	}

	const { p0, p1, p2, p3 } = c;
	const minX = Math.min(p0.x, p1.x, p2.x, p3.x);
	const minY = Math.min(p0.y, p1.y, p2.y, p3.y);

	return {
		x: minX,
		y: minY,
		width: Math.max(p0.x, p1.x, p2.x, p3.x) - minX,
		height: Math.max(p0.y, p1.y, p2.y, p3.y) - minY
	};
}
