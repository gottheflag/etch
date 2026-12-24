/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { removeOverlaps } from "../pathfinder/operations/shape-modes.js";
import type { Contour, Point, Segment } from "../types.js";
import { round } from "../math/basic.js";
import type { StrokeOutline } from "./types.js";
import type { StrokeOptions } from "./options.js";
import type { PathInput } from "../geometry/types.js";
import { toSubpaths } from "../geometry/subpaths.js";
import { applyDashes, normalizeDashes } from "./dash.js";
import { strokeSubpaths } from "./outline/subpath.js";
import type { OutContour } from "./types.js";
import { variableStroke } from "./variable/stroke.js";

/**
 * Convert a stroke into its filled outline — the equivalent of
 * Illustrator's *Object › Path › Outline Stroke*.
 *
 * The result reproduces what a renderer draws for
 * `stroke-width`, `stroke-linejoin`, `stroke-linecap`, `stroke-miterlimit`,
 * `stroke-dasharray` and `stroke-dashoffset`, as closed contours made of
 * lines and cubic Béziers, to be filled with `fill-rule="nonzero"`.
 *
 * Offset curves are fitted adaptively: every generated curve is checked
 * against the exact offset at several points and subdivided until it is
 * within `tolerance`.
 *
 * @param input SVG path data, path segments, or contours (`contour.closed`
 * decides whether a contour is stroked as closed; missing means open).
 * @param options Stroke properties. See {@link StrokeOptions}.
 * @returns The outline as path data, segments and contours.
 *
 * @example
 * ```ts
 * const { d } = outlineStroke("M10 10 L90 10 L90 90", {
 *   width: 8, join: "round", cap: "round"
 * });
 * // <path d={d} fill="black"/> renders like the stroked path.
 * ```
 */
export function outlineStroke(
	input: PathInput,
	options: StrokeOptions = {}
): StrokeOutline {
	const width = options.width ?? 1;

	if (!(width > 0) || !Number.isFinite(width)) {
		return {
			d: "",
			segments: [],
			contours: []
		};
	}

	const tolerance = options.tolerance !== undefined && options.tolerance > 0
		? options.tolerance
		: width / 200;
	const miterLimit = options.miterLimit !== undefined && options.miterLimit >= 1
		? options.miterLimit
		: 4;

	const dashes = normalizeDashes(options.dashArray);

	const precision = options.precision
		?? Math.min(12, Math.max(0, Math.ceil(-Math.log10(tolerance)) + 1));

	if (options.clean && !dashes) {
		// Clean outlines are built as a union of exact pieces (one band per
		// curve, one piece per join and cap) resolved by the Pathfinder: robust
		// where the raw outline folds over itself, and exact for lines and
		// circular arcs.
		const cap = options.cap ?? "butt";

		const merged = variableStroke(
			input,
			{
				width,
				join: options.join ?? "miter",
				miterLimit,
				startCap: cap,
				endCap: cap,
				tolerance
			}
		);

		return serialize(
			merged.map(c => ({ start: c.start, segments: c.curves })),
			precision
		);
	}

	let subpaths = toSubpaths(input, tolerance / 4);

	if (dashes) {
		subpaths = applyDashes(subpaths, dashes, options.dashOffset ?? 0);
	}

	const contours = strokeSubpaths(subpaths, {
		halfWidth: width / 2,
		join: options.join ?? "miter",
		cap: options.cap ?? "butt",
		miterLimit,
		tolerance: tolerance * 0.75
	});

	if (options.clean && contours.length > 0) {
		const merged = removeOverlaps(
			contours.map(c => ({
				start: c.start,
				curves: c.segments,
				closed: true
			})),
			{ tolerance: tolerance * 1e-3 }
		);

		return serialize(
			merged.map(c => ({ start: c.start, segments: c.curves })),
			precision
		);
	}

	return serialize(contours, precision);
}

/** Convert internal contours to the public result. */
function serialize(contours: OutContour[], precision: number): StrokeOutline {
	const segments: Segment[] = [];
	const out: Contour[] = [];
	const parts: string[] = [];
	const n = (x: number) => round(x, precision);

	const fmt = (x: number) => {
		const s = String(n(x));

		return s;
	};

	for (const c of contours) {
		if (c.segments.length === 0) {
			continue;
		}

		const points: Point[] = [
			{ x: c.start.x, y: c.start.y, onCurve: true, on: true }
		];

		segments.push({ command: "M", values: [ n(c.start.x), n(c.start.y) ] });

		let d = `M${fmt(c.start.x)} ${fmt(c.start.y)}`;

		const last = c.segments.length - 1;

		for (let i = 0; i <= last; i++) {
			const s = c.segments[ i ];

			// The closing line back to the start is implied by Z.
			if (i === last
				&& s.line
				&& Math.abs(s.p3.x - c.start.x) + Math.abs(s.p3.y - c.start.y) === 0) {
				break;
			}

			if (s.line) {
				segments.push({
					command: "L",
					values: [ n(s.p3.x), n(s.p3.y) ]
				});
				d += `L${fmt(s.p3.x)} ${fmt(s.p3.y)}`;
			} else {
				segments.push({
					command: "C",
					values: [
						n(s.p1.x),
						n(s.p1.y),
						n(s.p2.x),
						n(s.p2.y),
						n(s.p3.x),
						n(s.p3.y)
					]
				});
				d += `C${fmt(s.p1.x)} ${fmt(s.p1.y)} ${fmt(s.p2.x)} ${fmt(s.p2.y)} ${fmt(s.p3.x)} ${fmt(s.p3.y)}`;
				points.push(
					{ x: s.p1.x, y: s.p1.y, onCurve: false, on: false },
					{ x: s.p2.x, y: s.p2.y, onCurve: false, on: false }
				);
			}

			// The final point duplicates the start of a closed contour.
			if (i < last) {
				points.push({ x: s.p3.x, y: s.p3.y, onCurve: true, on: true });
			}
		}

		segments.push({ command: "Z", values: [] });
		parts.push(d + "Z");
		out.push({ points, closed: true });
	}

	return {
		d: parts.join(""),
		segments,
		contours: out
	};
}
