/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../geometry/types.js";
import { chain, arcCurves } from "./curves.js";

/** Ellipse centred at `(cx, cy)`, four cubic quarter arcs. */
export function ellipsePath(
	cx: number,
	cy: number,
	rx: number,
	ry = rx
): CurvePath {
	if (!(rx > 0 && ry > 0)) {
		return [];
	}

	return [
		chain(arcCurves({ x: cx, y: cy }, rx, ry, -Math.PI, Math.PI), true)
	];
}

/** Circle centred at `(cx, cy)`. */
export function circlePath(cx: number, cy: number, r: number): CurvePath {
	return ellipsePath(cx, cy, r, r);
}
