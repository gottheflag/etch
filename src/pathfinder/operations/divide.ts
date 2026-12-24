/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { reverseCurve } from "../../geometry/curve/split.js";
import { arrange } from "../arrangement/arrange.js";
import { NONE, members } from "../coverage.js";
import { link } from "../link/loops.js";
import { splitRegions } from "./split-regions.js";
import type { PathfinderOptions } from "../options.js";
import type { OperandInput, CurveFace, Directed, Coverage } from "../types.js";
import { done } from "./run.js";

/**
 * Pathfinder **Divide**: split the operands into every distinct region of
 * their overlap. Each face reports which operands cover it, so a design tool
 * can give it the fill of its topmost operand.
 */
export function divide(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): CurveFace[] {
	if (operands.length === 0) {
		return [];
	}

	const arr = arrange(operands, options);
	// Half-edges: each piece separating different coverage, once per side that
	// is covered.
	const half: Directed[] = [];
	const owner: Coverage[] = [];

	for (const p of arr.pieces) {
		if (p.left === p.right) {
			continue;
		}

		if (p.left !== NONE) {
			half.push({
				curve: p.curve,
				from: p.from,
				to: p.to,
				origin: p.origin,
				reversed: false
			});
			owner.push(p.left);
		}

		if (p.right !== NONE) {
			half.push({
				curve: reverseCurve(p.curve),
				from: p.to,
				to: p.from,
				origin: p.origin,
				reversed: true
			});
			owner.push(p.right);
		}
	}

	// Link per coverage so a face never borrows edges of a neighbour.
	const groups = new Map<Coverage, Directed[]>();

	half.forEach((h, i) => {
		const g = groups.get(owner[ i ]);

		if (g) {
			g.push(h);
		} else {
			groups.set(owner[ i ], [ h ]);
		}
	});

	const faces: CurveFace[] = [];

	for (const [ mask, list ] of groups) {
		const operandsOf = members(mask);

		for (const path of splitRegions(link(list, arr))) {
			faces.push({
				path,
				operands: operandsOf,
				top: operandsOf[ operandsOf.length - 1 ]
			});
		}
	}

	return done(arr, options, faces);
}
