/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { deviation } from "../geometry/deviation.js";
import type { PathInput } from "../geometry/types.js";
import { removeAnchor } from "./remove-anchor.js";
import type { RemoveAnchorsResult } from "./types.js";

/**
 * Remove anchors with the smallest change of shape (Smart Anchor Removal),
 * reporting how far the outline moved. With `tolerance`, an anchor whose
 * removal would move the outline further is kept and listed in `kept`.
 */
export function removeAnchors(
	input: PathInput,
	anchors: ReadonlyArray<readonly [ number, number ]>,
	options: { tolerance?: number } = {}
): RemoveAnchorsResult {
	const original = toCurvePath(input);
	let path = original;
	const removed: Array<[ number, number ]> = [];
	const kept: Array<[ number, number ]> = [];

	// Highest anchor first, so earlier indices stay valid.
	const order = [ ...anchors ].sort((a, b) => a[ 0 ] - b[ 0 ]
		|| b[ 1 ] - a[ 1 ]);

	for (const [ c, a ] of order) {
		const next = removeAnchor(path, c, a);

		if (options.tolerance !== undefined
			&& deviation(next, original).max > options.tolerance) {
			kept.push([ c, a ]);
			continue;
		}

		path = next;
		removed.push([ c, a ]);
	}

	return {
		path,
		removed,
		kept,
		deviation: deviation(path, original).max
	};
}
