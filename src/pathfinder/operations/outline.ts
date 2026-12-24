/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import { arrange } from "../arrangement/arrange.js";
import { members } from "../coverage.js";
import type { PathfinderOptions } from "../options.js";
import type { OperandInput } from "../types.js";
import { done } from "./run.js";

/**
 * Pathfinder **Outline**: every piece of every operand's outline, split at
 * all intersections, as open single-curve paths. Coincident pieces appear
 * once. Each entry lists the operands on its two sides.
 */
export function outline(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): Array<{ path: CurvePath; left: number[]; right: number[] }> {
	if (operands.length === 0) {
		return [];
	}

	const arr = arrange(operands, options);
	const list = members;

	return done(
		arr,
		options,
		arr.pieces.filter(p => p.left !== p.right).map(p => ({
			path: [
				{
					start: { ...p.curve.p0 },
					curves: [
						{
							...p.curve,
							p0: { ...p.curve.p0 },
							p3: { ...p.curve.p3 }
						}
					],
					closed: false
				}
			],
			left: list(p.left),
			right: list(p.right)
		}))
	);
}
