/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { isFlat } from "../geometry/curve/flatness.js";
import { curveLength } from "../geometry/curve/length.js";
import { tangentAt } from "../geometry/curve/evaluate.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { PathInput, CurvePath } from "../geometry/types.js";
import type { Vector } from "../types.js";
import type { AnchorKind } from "./types.js";

import { dist } from "../math/vector.js";

/**
 * Convert an anchor (Convert Anchor Point). `anchor` indexes the anchors of
 * the contour: anchor `i` is the start of curve `i` (for closed contours,
 * anchor 0 joins the last and first curves).
 *
 * - `"corner"` retracts both handles onto the anchor.
 * - `"smooth"` makes the handles collinear, keeping their lengths.
 * - `"symmetric"` makes them collinear and of equal length.
 */
export function convertAnchor(
	input: PathInput,
	contour: number,
	anchor: number,
	kind: AnchorKind
): CurvePath {
	const path = toCurvePath(input);
	const c = path[ contour ];

	if (!c) {
		return path;
	}

	const curves = c.closed ? fillCurves(c) : c.curves;

	c.curves = curves;

	const n = curves.length;
	const after = anchor < n ? curves[ anchor ] : undefined;

	const before = anchor > 0
		? curves[ anchor - 1 ]
		: c.closed ? curves[ n - 1 ] : undefined;

	const p = after?.p0 ?? before?.p3;

	if (!p) {
		return path;
	}

	if (kind === "corner") {
		if (after) {
			delete after.arc;
			after.p1 = { ...p };
			after.line = isFlat(after, 0) || undefined;

			if (!after.line) {
				delete after.line;
			}
		}

		if (before) {
			delete before.arc;
			before.p2 = { ...p };
		}

		return path;
	}

	// Direction through the anchor from the existing geometry.
	const inDir = before ? tangentAt(before, 1) : undefined;
	const outDir = after ? tangentAt(after, 0) : undefined;
	let dir: Vector;

	if (inDir && outDir) {
		dir = {
			x: inDir.x + outDir.x,
			y: inDir.y + outDir.y
		};
	} else {
		dir = (inDir ?? outDir)!;
	}

	let l = Math.hypot(dir.x, dir.y);

	if (l < 1e-12) {
		// Handles retracted or opposite: use the chord between the neighbours.
		const a = before?.p0 ?? p;
		const b = after?.p3 ?? p;

		dir = {
			x: b.x - a.x,
			y: b.y - a.y
		};
		l = Math.hypot(dir.x, dir.y) || 1;
	}

	dir = {
		x: dir.x / l,
		y: dir.y / l
	};

	let lin = before ? dist(before.p2, p) : 0;
	let lout = after ? dist(after.p1, p) : 0;

	if (lin < 1e-12 && before) {
		lin = curveLength(before) / 3;
	}

	if (lout < 1e-12 && after) {
		lout = curveLength(after) / 3;
	}

	if (kind === "symmetric") {
		lin = lout = (lin + lout) / 2 || Math.max(lin, lout);
	}

	// Editing a handle turns an exact arc into a free cubic.
	if (before) {
		before.p2 = {
			x: p.x - dir.x * lin,
			y: p.y - dir.y * lin
		};
		delete before.line;
		delete before.arc;
	}

	if (after) {
		after.p1 = {
			x: p.x + dir.x * lout,
			y: p.y + dir.y * lout
		};
		delete after.line;
		delete after.arc;
	}

	return path;
}
