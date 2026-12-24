/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Box } from "../geometry/types.js";
import type { DistributeMode, Offset } from "./types.js";

/**
 * Offsets that distribute boxes along `axis`. The outermost boxes stay put;
 * `"spacing"` makes the gaps equal (or exactly `gap` when given, starting
 * from the first box), the others space the chosen edge/centre evenly.
 */
export function distributeBoxes(
	boxes: readonly Box[],
	axis: "x" | "y",
	mode: DistributeMode = "spacing",
	gap?: number
): Offset[] {
	const n = boxes.length;
	const out: Offset[] = boxes.map(() => ({ dx: 0, dy: 0 }));

	if (n < 3 && gap === undefined) {
		return out;
	}

	const pos = (b: Box) => (axis === "x" ? b.x : b.y);
	const size = (b: Box) => (axis === "x" ? b.width : b.height);

	const order = boxes.map((b, i) => i).sort((a, b) => pos(boxes[ a ])
		+ size(boxes[ a ]) / 2
		- (pos(boxes[ b ]) + size(boxes[ b ]) / 2));

	const set = (i: number, v: number) => {
		if (axis === "x") {
			out[ i ].dx = v - pos(boxes[ i ]);
		} else {
			out[ i ].dy = v - pos(boxes[ i ]);
		}
	};

	const first = boxes[ order[ 0 ] ];
	const last = boxes[ order[ n - 1 ] ];

	if (mode === "spacing") {
		const total = order.reduce((s, i) => s + size(boxes[ i ]), 0);

		const g = gap
			?? (pos(last) + size(last) - pos(first) - total) / (n - 1);

		let cursor = pos(first);

		for (const i of order) {
			set(i, cursor);
			cursor += size(boxes[ i ]) + g;
		}

		return out;
	}

	const anchor = (b: Box) => pos(b) + (mode === "center"
		? size(b) / 2
		: mode === "end" ? size(b) : 0);

	const a0 = anchor(first);
	const a1 = anchor(last);

	order.forEach((i, k) => {
		const want = a0 + ((a1 - a0) * k) / (n - 1);

		set(i, want - (anchor(boxes[ i ]) - pos(boxes[ i ])));
	});

	return out;
}
