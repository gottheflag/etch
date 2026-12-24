/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { isPath, PATH } from "../../path/brand.js";
import type { Segment, Contour, Vector } from "../../types.js";
import { clonePath } from "./clone.js";
import { toSubpaths } from "../subpaths.js";
import type { PathInput, CurvePath, CurveContour } from "../types.js";
import type { ToCurveOptions } from "./options.js";

function isCurvePath(input: PathInput): input is CurvePath {
	return Array.isArray(input)
		&& input.length > 0
		&& "curves" in (input[ 0 ] as object);
}

/**
 * The curves of an input without copying when it already holds curves (a
 * `Path`'s cache or a `CurvePath`). For read-only use only.
 */
export function curvesOf(input: PathInput): CurvePath {
	if (isPath(input)) {
		return input[ PATH ].curves();
	}

	return isCurvePath(input) ? input : toCurvePath(input);
}

/**
 * Normalize any {@link PathInput} into a {@link CurvePath} (absolute cubics and
 * lines). Arcs keep their exact form in `Curve.arc` (quarter-turn pieces);
 * quadratics are converted exactly. A `CurvePath` input is returned as a deep
 * copy.
 */
export function toCurvePath(
	input: PathInput,
	options: ToCurveOptions = {}
): CurvePath {
	if (isPath(input)) {
		return clonePath(input[ PATH ].curves());
	}

	if (typeof input !== "string" && input.length === 0) {
		return [];
	}

	if (isCurvePath(input)) {
		return clonePath(input);
	}

	const tolerance = options.tolerance !== undefined && options.tolerance > 0
		? options.tolerance
		: 0;

	return toSubpaths(input as string | readonly Segment[] | readonly Contour[], tolerance).map(s => tidy({
		start: { x: s.start.x, y: s.start.y },
		curves: s.segments.map(c => ({ ...c })),
		closed: s.closed
	}));
}

/**
 * Drop degenerate (single-point) curves produced by float noise, e.g. the
 * `1e-16` closing line after an arc, and make joints and the closing point
 * exact so consecutive curves share their endpoints bit for bit.
 */
function tidy(c: CurveContour): CurveContour {
	const scale = Math.max(
		1,
		Math.abs(c.start.x),
		Math.abs(c.start.y),
		...c.curves.map(s => Math.max(Math.abs(s.p3.x), Math.abs(s.p3.y)))
	);

	const eps = scale * 1e-12;

	const near = (a: Vector, b: Vector) => Math.abs(a.x - b.x) <= eps
		&& Math.abs(a.y - b.y) <= eps;

	const curves = c.curves.filter(s => !(near(s.p0, s.p3)
		&& near(s.p0, s.p1)
		&& near(s.p0, s.p2)));

	let prev = c.start;

	for (const s of curves) {
		if (near(s.p0, prev)) {
			s.p0 = prev;
		}

		prev = s.p3;
	}

	const last = curves[ curves.length - 1 ];

	if (last && near(last.p3, c.start)) {
		last.p3 = c.start;
	}

	return {
		start: c.start,
		curves,
		closed: c.closed
	};
}
