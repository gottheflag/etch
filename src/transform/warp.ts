/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Deform paths with any point mapping while keeping them curves: each curve
 * is mapped as a cubic (end points exactly, handles through the mapping's
 * local derivative) and split only where that cubic strays further than
 * `tolerance` from the true image.
 */

import type { Vector } from "../types.js";
import type {
	Curve,
	CurveContour,
	CurvePath,
	PathInput
} from "../geometry/types.js";
import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { curveControlBounds } from "../geometry/curve/bounds.js";
import { splitCurve } from "../geometry/curve/split.js";
import { pointAt } from "../geometry/curve/evaluate.js";
import type { WarpOptions } from "./options.js";

// Where the fitted cubic is compared with the exact image (same parameter:
// conservative).
const SAMPLES = [ 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875 ];

function lineCurve(a: Vector, b: Vector): Curve {
	return {
		p0: a,
		p1: { x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3 },
		p2: { x: a.x + (2 * (b.x - a.x)) / 3, y: a.y + (2 * (b.y - a.y)) / 3 },
		p3: b,
		line: true
	};
}

/**
 * Apply a point mapping to a path (Path Deformation): envelopes, bends,
 * fisheyes, mapping along another path. The result stays made of cubic
 * curves within `tolerance` of the exact image; straight segments stay
 * lines where the mapping keeps them straight.
 *
 * The mapping should be continuous and differentiable; it is sampled, not
 * analysed.
 */
export function warpPath(
	input: PathInput,
	map: (p: Vector) => Vector,
	options: WarpOptions = {}
): CurvePath {
	const path = toCurvePath(input);
	let size = 0;

	for (const c of path) {
		for (const s of c.curves) {
			const b = curveControlBounds(s);

			size = Math.max(
				size,
				b.width,
				b.height,
				Math.abs(b.x),
				Math.abs(b.y)
			);
		}
	}

	const tol = options.tolerance ?? Math.max(size, 1e-9) * 1e-3;
	const depth = options.maxDepth ?? 12;
	const h = Math.max(size, 1) * 1e-6;

	// Derivative of the mapping along a direction, by central differences.
	const along = (p: Vector, d: Vector): Vector => {
		const l = Math.hypot(d.x, d.y);

		if (l === 0) {
			return {
				x: 0,
				y: 0
			};
		}

		const u = {
			x: d.x / l,
			y: d.y / l
		};

		const a = map({ x: p.x + u.x * h, y: p.y + u.y * h });
		const b = map({ x: p.x - u.x * h, y: p.y - u.y * h });

		return {
			x: ((a.x - b.x) / (2 * h)) * l,
			y: ((a.y - b.y) / (2 * h)) * l
		};
	};

	const cache = new Map<Vector, Vector>();

	const image = (p: Vector) => {
		let q = cache.get(p);

		if (!q) {
			q = map(p);
			cache.set(p, q);
		}

		return q;
	};

	const mapCurve = (c: Curve, level: number, out: Curve[]): void => {
		const p0 = image(c.p0);
		const p3 = image(c.p3);

		if (c.line) {
			// A line whose image is still straight (perspective, affine maps)
			// stays one line,
			// even if the mapping moves points along it unevenly.
			const dx = p3.x - p0.x;
			const dy = p3.y - p0.y;
			const l2 = dx * dx + dy * dy;
			let straight = l2 > 0;

			for (const t of [ 0.25, 0.5, 0.75 ]) {
				if (!straight) {
					break;
				}

				const m = map(pointAt(c, t));
				const along = ((m.x - p0.x) * dx + (m.y - p0.y) * dy) / l2;
				const off = Math.abs((m.x - p0.x) * dy - (m.y - p0.y) * dx) / Math.sqrt(l2);

				straight = off <= tol * 1e-3 && along > 0 && along < 1;
			}

			if (straight) {
				// The ends must leave along the chord too (samples alone can
				// sit on zeros of a wave).
				const third = {
					x: (c.p3.x - c.p0.x) / 3,
					y: (c.p3.y - c.p0.y) / 3
				};

				const d0 = along(c.p0, third);
				const d1 = along(c.p3, third);
				const l = Math.sqrt(l2);

				straight = Math.abs(d0.x * dy - d0.y * dx) / l <= tol * 1e-3
					&& Math.abs(d1.x * dy - d1.y * dx) / l <= tol * 1e-3;
			}

			if (straight) {
				out.push({
					p0,
					p1: { x: p0.x + dx / 3, y: p0.y + dy / 3 },
					p2: { x: p0.x + (2 * dx) / 3, y: p0.y + (2 * dy) / 3 },
					p3,
					line: true
				});

				return;
			}
		}

		const src: Curve = c.line
			? {
				p0: c.p0,
				p1: {
					x: c.p0.x + (c.p3.x - c.p0.x) / 3,
					y: c.p0.y + (c.p3.y - c.p0.y) / 3
				},
				p2: {
					x: c.p0.x + (2 * (c.p3.x - c.p0.x)) / 3,
					y: c.p0.y + (2 * (c.p3.y - c.p0.y)) / 3
				},
				p3: c.p3
			}
			: c;

		const d0 = along(
			src.p0,
			{ x: src.p1.x - src.p0.x, y: src.p1.y - src.p0.y }
		);

		const d1 = along(
			src.p3,
			{ x: src.p3.x - src.p2.x, y: src.p3.y - src.p2.y }
		);

		const out3: Curve = {
			p0,
			p1: { x: p0.x + d0.x, y: p0.y + d0.y },
			p2: { x: p3.x - d1.x, y: p3.y - d1.y },
			p3
		};

		let err = 0;

		for (const t of SAMPLES) {
			const want = map(pointAt(c, t));
			const got = pointAt(out3, t);

			err = Math.max(err, Math.hypot(want.x - got.x, want.y - got.y));
		}

		if (err > tol && level < depth) {
			const [ a, b ] = splitCurve(c, 0.5);

			mapCurve(a, level + 1, out);
			mapCurve(b, level + 1, out);

			return;
		}

		if (c.line) {
			// Still straight if the fitted cubic's handles lie on the chord.
			const dx = p3.x - p0.x;
			const dy = p3.y - p0.y;
			const l = Math.hypot(dx, dy);

			const off = (q: Vector) => (l > 0
				? Math.abs((q.x - p0.x) * dy - (q.y - p0.y) * dx) / l
				: Math.hypot(q.x - p0.x, q.y - p0.y));

			if (Math.max(off(out3.p1), off(out3.p2)) <= tol * 1e-3) {
				out3.line = true;
			}
		}

		out.push(out3);
	};

	return path.map((c): CurveContour => {
		const curves: Curve[] = [];

		for (const s of c.curves) {
			mapCurve(s, 0, curves);
		}

		if (c.closed && c.curves.length > 0) {
			// The implicit closing line bends too; keep it implicit if its
			// image is still straight.
			const last = c.curves[ c.curves.length - 1 ].p3;

			if (last.x !== c.start.x || last.y !== c.start.y) {
				const closing: Curve[] = [];

				mapCurve(lineCurve(last, c.start), 0, closing);

				if (!(closing.length === 1 && closing[ 0 ].line)) {
					curves.push(...closing);
				}
			}
		}

		for (let i = 1; i < curves.length; i++) {
			curves[ i ] = {
				...curves[ i ],
				p0: curves[ i - 1 ].p3
			};
		}

		return {
			start: curves[ 0 ]?.p0 ?? image(c.start),
			curves,
			closed: c.closed
		};
	});
}
