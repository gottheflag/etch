/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { sameEllipse } from "../arc/same-ellipse.js";
import { fillCurves } from "../measure/fill-curves.js";
import type { PathInput, CurveContour, Curve } from "../types.js";
import { recognizeArcs } from "./arcs.js";
import { TAU } from "./ellipse.js";
import type { RecognizeShapeOptions } from "./options.js";
import type { Primitive } from "./types.js";
import { dist } from "../../math/vector.js";

/**
 * Recognize a primitive in a single closed contour: a circle or ellipse,
 * a rectangle (rotated, with equal rounded corners or not), or a polygon
 * (flagged `regular` when all sides and angles are equal). Cubic arcs are
 * recognized first, so drawn or imported circles count too. Returns `null`
 * when the contour is none of these.
 */
export function recognizeShape(
	input: PathInput,
	options: RecognizeShapeOptions = {}
): Primitive | null {
	const tol = options.tolerance ?? 1e-3;
	const path = recognizeArcs(input, { tolerance: tol });

	if (path.length !== 1 || !path[ 0 ].closed) {
		return null;
	}

	const contour: CurveContour = path[ 0 ];

	const curves = fillCurves(contour).filter(c => dist(c.p0, c.p3) > tol
		|| !c.line);

	if (curves.length === 0) {
		return null;
	}

	// Ellipse: only arcs, all on one ellipse, a full turn.
	if (curves.every(c => c.arc)) {
		const first = curves[ 0 ].arc!;
		const total = curves.reduce((s, c) => s + c.arc!.sweep, 0);

		if (curves.every(c => sameEllipse(first, c.arc!, tol))
			&& Math.abs(Math.abs(total) - TAU) < 1e-6) {
			let rotation = first.rotation;
			let rx = first.rx;
			let ry = first.ry;

			// Report the long axis as rx, rotation in (−90°, 90°].
			if (ry > rx) {
				[ rx, ry ] = [ ry, rx ];
				rotation += Math.PI / 2;
			}

			rotation -= Math.PI * Math.ceil((rotation - Math.PI / 2) / Math.PI);

			if (Math.abs(rx - ry) <= tol) {
				rotation = 0;
			}

			return {
				kind: "ellipse",
				center: { ...first.center },
				rx,
				ry,
				rotation
			};
		}

		return null;
	}

	// Polygon: only lines. Merge collinear sides first.
	if (curves.every(c => c.line)) {
		const pts: Vector[] = [];
		const n = curves.length;

		for (let i = 0; i < n; i++) {
			const prev = curves[ (i + n - 1) % n ];
			const cur = curves[ i ];
			// Keep the vertex unless it lies on the straight line through its
			// neighbours.
			const a = prev.p0;
			const p = cur.p0;
			const b = cur.p3;

			const d = {
				x: b.x - a.x,
				y: b.y - a.y
			};

			const l = Math.hypot(d.x, d.y);

			const off = l > 0
				? Math.abs((p.x - a.x) * d.y - (p.y - a.y) * d.x) / l
				: dist(p, a);
			const between = (p.x - a.x) * d.x + (p.y - a.y) * d.y > 0
				&& (b.x - p.x) * d.x + (b.y - p.y) * d.y > 0;

			if (off > tol || !between) {
				pts.push({ ...p });
			}
		}

		if (pts.length < 3) {
			return null;
		}

		const sides = pts.map((p, i) => dist(p, pts[ (i + 1) % pts.length ]));

		const turns = pts.map((p, i) => {
			const a = pts[ (i + pts.length - 1) % pts.length ];
			const b = pts[ (i + 1) % pts.length ];

			return Math.atan2(
				(p.x - a.x) * (b.y - p.y) - (p.y - a.y) * (b.x - p.x),
				(p.x - a.x) * (b.x - p.x) + (p.y - a.y) * (b.y - p.y)
			);
		});

		const same = (xs: number[], t: number) => xs.every(x => Math.abs(x - xs[ 0 ]) <= t);

		if (pts.length === 4
			&& turns.every(t => Math.abs(Math.abs(t) - Math.PI / 2) < 1e-6)
			&& same(turns.map(Math.sign), 0)) {
			const center = {
				x: (pts[ 0 ].x + pts[ 2 ].x) / 2,
				y: (pts[ 0 ].y + pts[ 2 ].y) / 2
			};

			let width = sides[ 0 ];
			let height = sides[ 1 ];

			let rotation = Math.atan2(
				pts[ 1 ].y - pts[ 0 ].y,
				pts[ 1 ].x - pts[ 0 ].x
			);

			// Report the rotation in (−45°, 45°], swapping the sides to match.
			while (rotation > Math.PI / 4 + 1e-12) {
				rotation -= Math.PI / 2;
				[ width, height ] = [ height, width ];
			}

			while (rotation <= -Math.PI / 4 + 1e-12) {
				rotation += Math.PI / 2;
				[ width, height ] = [ height, width ];
			}

			if (Math.abs(rotation) < 1e-12) {
				rotation = 0;
			}

			return {
				kind: "rect",
				center,
				width,
				height,
				rotation,
				radius: 0
			};
		}

		return {
			kind: "polygon",
			points: pts,
			regular: same(sides, tol) && same(turns, 1e-6)
		};
	}

	// Rounded rectangle: four sides, four quarter circles of one radius.
	const arcs = curves.filter(c => c.arc);
	const lines = curves.filter(c => c.line);

	if (arcs.length >= 4
		&& lines.length >= 2
		&& arcs.length + lines.length === curves.length) {
		const r = arcs[ 0 ].arc!.rx;
		// Group consecutive arcs into corners.
		const corners: Curve[][] = [];

		for (const c of curves) {
			if (!c.arc) {
				continue;
			}

			const last = corners[ corners.length - 1 ];

			if (last && last[ last.length - 1 ].p3 === c.p0) {
				last.push(c);
			} else {
				corners.push([ c ]);
			}
		}

		if (corners.length === 5
			&& corners[ 4 ][ corners[ 4 ].length - 1 ].p3 === corners[ 0 ][ 0 ].p0) {
			corners[ 0 ].unshift(...corners.pop()!);
		}

		const quarter = (g: Curve[]) => Math.abs(Math.abs(g.reduce(
			(s, c) => s + c.arc!.sweep,
			0
		)) - Math.PI / 2) < 1e-6;

		if (corners.length === 4
			&& corners.every(quarter)
			&& arcs.every(c => Math.abs(c.arc!.rx - r) <= tol
				&& Math.abs(c.arc!.ry - r) <= tol)) {
			const centres = corners.map(g => g[ 0 ].arc!.center);

			const inner = recognizeShape(
				[
					{
						start: centres[ 0 ],
						curves: centres.map((p, i) => lineCurveOf(
							p,
							centres[ (i + 1) % 4 ]
						)),
						closed: true
					}
				],
				{ tolerance: tol }
			);

			if (inner && inner.kind === "rect") {
				return {
					...inner,
					width: inner.width + 2 * r,
					height: inner.height + 2 * r,
					radius: r
				};
			}
		}
	}

	return null;
}

function lineCurveOf(a: Vector, b: Vector): Curve {
	return {
		p0: a,
		p1: { x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3 },
		p2: { x: a.x + 2 * (b.x - a.x) / 3, y: a.y + 2 * (b.y - a.y) / 3 },
		p3: b,
		line: true
	};
}
