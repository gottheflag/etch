/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { WindingIndex } from "../../geometry/measure/winding.js";
import { selfIntersectCurve } from "../../geometry/intersect/self.js";
import { overlappingPairs } from "../../geometry/intersect/pairs.js";
import { intersectCurves } from "../../geometry/intersect/curves.js";
import { subCurve } from "../../geometry/curve/split.js";
import { curveLength } from "../../geometry/curve/length.js";
import { pointAt } from "../../geometry/curve/evaluate.js";
import { translateArc } from "../../geometry/arc/edit.js";
import type { PathInput, Curve } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import { only, NONE } from "../coverage.js";
import type { PathfinderOptions } from "../options.js";
import type {
	OperandInput,
	Arrangement,
	SourceInfo,
	Origin,
	Coverage,
	Piece,
	PathfinderReport
} from "../types.js";
import { prepare, boxOf } from "./prepare.js";
import type { Source } from "./types.js";
import { sides } from "./sides.js";

/**
 * Build the planar arrangement of the operands: every outline split at every
 * intersection, with the operands covering each side of each piece.
 *
 * @param operands Filled operands; operand `i` is bit `i` of the coverage.
 * @param options Fill rule and vertex tolerance.
 * @param cuts Open or closed curves that split regions without covering any
 * area (knife lines). Their pieces have the same coverage on both sides and
 * are marked `cut: true`.
 */
export function arrange(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {},
	cuts: readonly PathInput[] = []
): Arrangement {
	const { paths, cutPaths, rules, offset, tolerance, hitEps, contourIndex } = prepare(
		operands,
		cuts,
		options
	);

	const indexes = paths.map(p => new WindingIndex(p));
	const sources: Source[] = [];
	const provenance: SourceInfo[] = [];

	paths.forEach((p, op) => p.forEach((c, ci) => c.curves.forEach((s, k) => {
		sources.push({ c: s, op, box: boxOf(s) });
		provenance.push({
			operand: op,
			contour: contourIndex[ op ][ ci ],
			curve: k
		});
	})));
	// Cuts come after the outlines, so a cut lying on an outline is
	// deduplicated away.
	cutPaths.forEach((p, blade) => p.forEach((c, ci) => c.curves.forEach((s, k) => {
		sources.push({ c: s, op: -1, box: boxOf(s) });
		provenance.push({ operand: -1, blade, contour: ci, curve: k });
	})));

	// 1. Split parameters for every source curve.
	const splits: number[][] = sources.map(() => []);
	const indexed = sources.map((s, i) => ({ ...s, i }));

	for (const s of indexed) {
		for (const h of selfIntersectCurve(s.c, { tolerance: hitEps })) {
			splits[ s.i ].push(h.ta, h.tb);
		}
	}

	for (const [ a, b ] of overlappingPairs(indexed, null, tolerance)) {
		for (const h of intersectCurves(
			a.c,
			b.c,
			{ tolerance: Math.max(hitEps, tolerance * 0.1) }
		)) {
			splits[ a.i ].push(h.ta);
			splits[ b.i ].push(h.tb);
		}
	}

	// 2. Vertices: a uniform grid hash merging points closer than `tolerance`.
	const nodes: Vector[] = [];
	// Cells keyed by a number (a hash of the cell; two cells sharing a key only
	// share a list).
	const grid = new Map<number, number[]>();
	const cell = tolerance * 4;
	const key = (gx: number, gy: number) => (gx * 73856093) ^ (gy * 19349663);
	let maxSnap = 0;
	let ambiguous = 0;

	const node = (p: Vector): number => {
		const gx = Math.floor(p.x / cell);
		const gy = Math.floor(p.y / cell);

		for (let dx = -1; dx <= 1; dx++) {
			for (let dy = -1; dy <= 1; dy++) {
				const list = grid.get(key(gx + dx, gy + dy));

				if (list) {
					for (const id of list) {
						const q = nodes[ id ];

						if (Math.abs(q.x - p.x) <= tolerance
							&& Math.abs(q.y - p.y) <= tolerance) {
							const moved = Math.hypot(q.x - p.x, q.y - p.y);

							if (moved > maxSnap) {
								maxSnap = moved;
							}

							return id;
						}
					}
				}
			}
		}

		const id = nodes.length;

		nodes.push({ x: p.x, y: p.y });

		const k = key(gx, gy);
		const list = grid.get(k);

		if (list) {
			list.push(id);
		} else {
			grid.set(k, [ id ]);
		}

		return id;
	};

	// 3. Pieces.
	const raw: Array<{
		curve: Curve;
		from: number;
		to: number;
		origin: Origin;
	}> = [];

	sources.forEach((s, i) => {
		const ts = [
			0,
			...splits[ i ].filter(t => t > 1e-9
				&& t < 1 - 1e-9).sort((a, b) => a - b),
			1
		];

		const uniq: number[] = [];

		for (const t of ts) {
			if (uniq.length === 0 || t - uniq[ uniq.length - 1 ] > 1e-9) {
				uniq.push(t);
			}
		}

		uniq[ uniq.length - 1 ] = 1;

		for (let k = 0; k + 1 < uniq.length; k++) {
			const t0 = uniq[ k ];
			const t1 = uniq[ k + 1 ];

			const curve = t0 === 0 && t1 === 1
				? { ...s.c }
				: subCurve(s.c, t0, t1);

			const from = node(curve.p0);
			const to = node(curve.p3);

			if (from === to && curveLength(curve) <= tolerance * 4) {
				continue;
			}

			curve.p0 = nodes[ from ];
			curve.p3 = nodes[ to ];
			raw.push({ curve, from, to, origin: { source: i, t0, t1 } });
		}
	});

	// 4. Deduplicate coincident pieces (shared outlines).
	const byEnds = new Map<string, number[]>();
	const kept: typeof raw = [];

	for (const r of raw) {
		const k = r.from < r.to ? `${r.from}|${r.to}` : `${r.to}|${r.from}`;
		const mid = pointAt(r.curve, 0.5);
		const list = byEnds.get(k) ?? [];

		const dup = list.some(j => {
			const q = pointAt(kept[ j ].curve, 0.5);

			return Math.hypot(q.x - mid.x, q.y - mid.y) <= tolerance * 16;
		});

		if (dup) {
			continue;
		}

		list.push(kept.length);
		byEnds.set(k, list);
		kept.push(r);
	}

	// 5. Coverage on both sides of every piece.
	// Winding is zero outside an operand's bounds: skip those operands quickly.
	const boxes = paths.map(path => {
		let x0 = Infinity;
		let y0 = Infinity;
		let x1 = -Infinity;
		let y1 = -Infinity;

		for (const c of path) {
			for (const s of c.curves) {
				for (const q of [ s.p0, s.p1, s.p2, s.p3 ]) {
					if (q.x < x0) {
						x0 = q.x;
					}

					if (q.x > x1) {
							x1 = q.x;
						}

					if (q.y < y0) {
							y0 = q.y;
						}

					if (q.y > y1) {
							y1 = q.y;
						}
				}
			}
		}

		// Arcs bulge past their cubic control points by a hair: pad.
		const pad = Math.max(x1 - x0, y1 - y0) * 1e-3 + tolerance;

		return {
			x0: x0 - pad,
			y0: y0 - pad,
			x1: x1 + pad,
			y1: y1 + pad
		};
	});

	// With many operands (a stroke's pieces, a pattern), a grid over the boxes
	// finds the few under a point.
	let gx0 = Infinity;
	let gy0 = Infinity;
	let gx1 = -Infinity;
	let gy1 = -Infinity;

	for (const b of boxes) {
		if (b.x0 <= b.x1) {
			gx0 = Math.min(gx0, b.x0);
			gy0 = Math.min(gy0, b.y0);
			gx1 = Math.max(gx1, b.x1);
			gy1 = Math.max(gy1, b.y1);
		}
	}

	const G = boxes.length > 16
		? Math.min(256, Math.ceil(Math.sqrt(boxes.length) * 2))
		: 1;

	const cw = (gx1 - gx0) / G || 1;
	const ch = (gy1 - gy0) / G || 1;

	const cellOf = (v: number, o: number, s: number) => Math.min(
		G - 1,
		Math.max(0, Math.floor((v - o) / s))
	);

	const cells: number[][] = Array.from({ length: G * G }, () => []);

	boxes.forEach((b, i) => {
		if (!(b.x0 <= b.x1)) {
			return;
		} // an empty operand covers nothing

		const a0 = cellOf(b.x0, gx0, cw);
		const a1 = cellOf(b.x1, gx0, cw);
		const c0 = cellOf(b.y0, gy0, ch);
		const c1 = cellOf(b.y1, gy0, ch);

		for (let y = c0; y <= c1; y++) {
			for (let x = a0; x <= a1; x++) {
				cells[ y * G + x ].push(i);
			}
		}
	});

	const bit = boxes.map((_, i) => only(i));

	const mask = (p: Vector): Coverage => {
		let m = NONE;

		if (!(p.x >= gx0 && p.x <= gx1 && p.y >= gy0 && p.y <= gy1)) {
			return m;
		}

		for (const i of cells[ cellOf(
			p.y,
			gy0,
			ch
		) * G + cellOf(p.x, gx0, cw) ]) {
			const b = boxes[ i ];

			if (p.x < b.x0 || p.x > b.x1 || p.y < b.y0 || p.y > b.y1) {
				continue;
			}

			const w = indexes[ i ].winding(p);

			if (rules[ i ] === "evenodd" ? (w & 1) === 1 : w !== 0) {
				m |= bit[ i ];
			}
		}

		return m;
	};

	const pieces: Piece[] = kept.map(r => {
		const [ left, right, unanimous ] = sides(r.curve, mask, tolerance);

		if (!unanimous) {
			ambiguous++;
		}

		return {
			curve: r.curve,
			from: r.from,
			to: r.to,
			left,
			right,
			origin: r.origin,
			cut: sources[ r.origin.source ]!.op < 0
		};
	});

	// Back to input coordinates. Nodes are shared by the pieces that meet
	// there, so they are
	// moved in place, once; neighbouring pieces keep bit-identical end points.
	const back = (p: Vector): Vector => ({
		x: p.x + offset.x,
		y: p.y + offset.y
	});

	for (const n of nodes) {
		n.x += offset.x;
		n.y += offset.y;
	}

	const backArc = (c: Curve, out: Curve): Curve => {
		if (c.arc) {
			out.arc = translateArc(c.arc, offset.x, offset.y);
		}

		return out;
	};

	for (const p of pieces) {
		p.curve = backArc(
			p.curve,
			{
				...p.curve,
				p0: nodes[ p.from ]!,
				p1: back(p.curve.p1),
				p2: back(p.curve.p2),
				p3: nodes[ p.to ]!
			}
		);
	}

	const input = sources.map(s => backArc(
		s.c,
		{
			...s.c,
			p0: back(s.c.p0),
			p1: back(s.c.p1),
			p2: back(s.c.p2),
			p3: back(s.c.p3)
		}
	));

	const report: PathfinderReport = {
		tolerance,
		vertices: nodes.length,
		pieces: pieces.length,
		maxSnap,
		ambiguousSides: ambiguous,
		unlinked: 0,
		slivers: 0,
		exact: ambiguous === 0
	};

	return {
		nodes,
		pieces,
		sources: input,
		provenance,
		count: operands.length,
		tolerance,
		report
	};
}
