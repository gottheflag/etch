/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import { arrange } from "../arrangement/arrange.js";
import { top } from "../coverage.js";
import { link } from "../link/loops.js";
import { select } from "../link/select.js";
import type { MergeOptions } from "../options.js";
import type { OperandInput } from "../types.js";
import { done } from "./run.js";

/**
 * Pathfinder **Merge**: like {@link trim}, but visible parts of operands
 * with the same group key are united. Returns one path per distinct key,
 * keyed by the key's first operand index.
 */
export function merge(
	operands: readonly OperandInput[],
	options: MergeOptions = {}
): Array<{ key: unknown; operands: number[]; path: CurvePath }> {
	if (operands.length === 0) {
		return [];
	}

	const keys = options.groups ?? operands.map((_, i) => i);
	const arr = arrange(operands, options);
	const distinct: unknown[] = [];

	for (const k of keys) {
		if (!distinct.includes(k)) {
			distinct.push(k);
		}
	}

	return done(arr, options, distinct.map(key => {
		const group = keys.map((k, i) => (k === key
			? i
			: -1)).filter(i => i >= 0);

		const path = link(select(arr, m => {
			const t = top(m);

			return t >= 0 && keys[ t ] === key;
		}), arr);

		return {
			key,
			operands: group,
			path
		};
	}));
}
