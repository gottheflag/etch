/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { curveBounds, curveControlBounds } from "../curve/bounds.js";
import type { Box, PathInput } from "../types.js";
import { asPath } from "./fill-curves.js";

/** Union of two boxes. */
export function unionBox(a: Box | null, b: Box | null): Box | null {
	if (!a) {
		return b;
	}

	if (!b) {
		return a;
	}

	const x = Math.min(a.x, b.x);
	const y = Math.min(a.y, b.y);

	return {
		x,
		y,
		width: Math.max(a.x + a.width, b.x + b.width) - x,
		height: Math.max(a.y + a.height, b.y + b.height) - y
	};
}

/** Tight bounding box of the geometry, or `null` when empty. */
export function bounds(input: PathInput): Box | null {
	let box: Box | null = null;

	for (const c of asPath(input)) {
		box = unionBox(
			box,
			{ x: c.start.x, y: c.start.y, width: 0, height: 0 }
		);

		for (const s of c.curves) {
			box = unionBox(box, curveBounds(s));
		}
	}

	return box;
}

/**
 * Bounding box of all points including control points, or `null` when empty.
 */
export function controlBounds(input: PathInput): Box | null {
	let box: Box | null = null;

	for (const c of asPath(input)) {
		box = unionBox(
			box,
			{ x: c.start.x, y: c.start.y, width: 0, height: 0 }
		);

		for (const s of c.curves) {
			box = unionBox(box, curveControlBounds(s));
		}
	}

	return box;
}
