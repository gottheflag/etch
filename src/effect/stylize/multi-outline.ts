/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { subtract } from "../../pathfinder/operations/shape-modes.js";
import type { OperandInput } from "../../pathfinder/types.js";
import { offsetsAt } from "../offsets.js";
import { regionOf } from "../region.js";
import type { MultiOutlineOptions } from "./options.js";
import type { OutlineRing } from "./types.js";

/**
 * **Multi Outline**: rings around a shape (or inside it, an inline), each
 * `width` wide with `gap` between the shape and the rings, the retro
 * badge and lettering look. Rings are exact offsets of the outline.
 *
 * @throws RangeError when `count` is not a positive integer, `width` is
 * not positive or `gap` is negative.
 */
export function multiOutline(
	shape: OperandInput,
	options: MultiOutlineOptions = {}
): OutlineRing[] {
	const {
		count = 3,
		width = 2,
		gap = 2,
		side = "outside",
		join = "round",
		...rest
	} = options;

	if (!Number.isInteger(count) || count < 1) {
		throw new RangeError(`multiOutline: count must be a positive integer (got ${count})`);
	}

	if (!(width > 0)) {
		throw new RangeError("multiOutline: width must be positive");
	}

	if (!(gap >= 0)) {
		throw new RangeError("multiOutline: gap must be zero or positive");
	}

	const region = regionOf(shape, rest);

	if (!region) {
		return [];
	}

	const spans = Array.from({ length: count }, (_, i) => {
		const from = gap + i * (width + gap);

		return [ from, from + width ];
	});

	const shapes = offsetsAt(
		region.path,
		spans.flat(),
		side === "inside" ? -1 : 1,
		join
	);

	const rings: OutlineRing[] = [];

	for (let i = 0; i < count && 2 * i < shapes.length; i++) {
		const [ from, to ] = spans[ i ];
		const near = from === 0 ? region.path : shapes[ 2 * i ];
		const far = shapes[ 2 * i + 1 ] ?? [];

		// Outside: the bigger offset minus the smaller; inside the reverse.
		const path = side === "inside"
			? subtract(near, [ far ], { tolerance: rest.tolerance })
			: subtract(far, [ near ], { tolerance: rest.tolerance });

		if (path.length === 0) {
			break;
		}

		rings.push({
			index: i,
			from,
			to,
			path
		});
	}

	return rings;
}
