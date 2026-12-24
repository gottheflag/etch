/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Box } from "../geometry/types.js";
import { unionOf } from "./bounds.js";
import type { AlignMode, Offset } from "./types.js";

/**
 * Offsets that align every box to `target` (default: the selection's bounding
 * box, as in Illustrator's "Align to Selection"). Pass a key object's box to
 * align to it instead.
 */
export function alignBoxes(
	boxes: readonly Box[],
	mode: AlignMode,
	target?: Box
): Offset[] {
	if (boxes.length === 0) {
		return [];
	}

	const t = target ?? unionOf(boxes);

	return boxes.map(b => {
		switch (mode) {
			case "left": return {
				dx: t.x - b.x,
				dy: 0
			};
			case "right": return {
				dx: t.x + t.width - (b.x + b.width),
				dy: 0
			};
			case "center": return {
				dx: t.x + t.width / 2 - (b.x + b.width / 2),
				dy: 0
			};
			case "top": return {
				dx: 0,
				dy: t.y - b.y
			};
			case "bottom": return {
				dx: 0,
				dy: t.y + t.height - (b.y + b.height)
			};
			case "middle": return {
				dx: 0,
				dy: t.y + t.height / 2 - (b.y + b.height / 2)
			};
		}
	});
}
