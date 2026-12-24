/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { reverseCurve } from "../../geometry/curve/split.js";
import type { PathInput, CurvePath } from "../../geometry/types.js";
import { arrange } from "../arrangement/arrange.js";
import { NONE } from "../coverage.js";
import { linkTraced } from "../link/traced.js";
import { select } from "../link/select.js";
import { splitRegions } from "./split-regions.js";
import type { SliceOptions } from "../options.js";
import type { OperandInput, Coverage, CurveSource } from "../types.js";
import { isPathList, done } from "./run.js";

/**
 * **Slice** (knife): cut a filled shape along one or more blades (open or
 * closed paths) into separate pieces.
 *
 * Cuts have zero width: neighbouring pieces share the exact same edge
 * (identical vertices and curves), so the pieces add up to the original
 * area and no material is removed. Every blade is split at every crossing,
 * so several blades, blades crossing each other, self-crossing blades and
 * blades passing through holes all work in one call. A blade only cuts where
 * it runs from boundary to boundary (or between other blades); parts that
 * end inside the shape without reaching another edge are ignored.
 *
 * @param shape The shape to cut (its fill rule applies).
 * @param blades One blade or a list of blades.
 * @returns The pieces, each with its own holes; the shape itself (as one
 * piece) when no blade crosses it.
 */
export function slice(
	shape: OperandInput,
	blades: PathInput | readonly PathInput[],
	options: SliceOptions = {}
): CurvePath[] {
	const list = Array.isArray(blades) && !isPathList(blades)
		? blades as unknown as readonly PathInput[]
		: [ blades as PathInput ];

	const arr = arrange([ shape ], { ...options, provenance: undefined }, list);
	const inside = (m: Coverage) => m !== NONE;

	// Boundary of the shape, oriented with the interior on the left.
	const directed = select(arr, inside);

	// Cut pieces inside the shape: interior on both sides.
	let cuts = arr.pieces.filter(p => p.cut
		&& inside(p.left)
		&& inside(p.right));

	// Drop dangling cut pieces (blade ends that stop inside the shape),
	// repeatedly, since removing one end can expose the next.
	const degree = new Map<number, number>();

	const bump = (n: number, d: number) => degree.set(
		n,
		(degree.get(n) ?? 0) + d
	);

	for (const d of directed) {
		bump(d.from, 1);
		bump(d.to, 1);
	}

	for (const p of cuts) {
		bump(p.from, 1);
		bump(p.to, 1);
	}

	for (let changed = true; changed;) {
		changed = false;
		cuts = cuts.filter(p => {
			const dangling = p.from !== p.to
				&& ((degree.get(p.from) ?? 0) < 2
					|| (degree.get(p.to) ?? 0) < 2);

			if (dangling) {
				bump(p.from, -1);
				bump(p.to, -1);
				changed = true;
			}

			return !dangling;
		});
	}

	for (const p of cuts) {
		const forward = directed.length;

		directed.push({
			curve: p.curve,
			from: p.from,
			to: p.to,
			origin: p.origin,
			reversed: false,
			twin: forward + 1
		});
		directed.push({
			curve: reverseCurve(p.curve),
			from: p.to,
			to: p.from,
			origin: p.origin,
			reversed: true,
			twin: forward
		});
	}

	let traced: Array<Array<CurveSource | null>> = [];

	const contours = linkTraced(directed, arr, options.provenance ? s => {
		traced = s;
	} : undefined);

	const pieces = splitRegions(contours);

	if (options.provenance) {
		const of = new Map(contours.map((c, i) => [ c, traced[ i ] ]));

		options.provenance(pieces.map(piece => piece.map(c => of.get(c)
			?? [])));
	}

	return done(arr, { ...options, provenance: undefined }, pieces);
}
