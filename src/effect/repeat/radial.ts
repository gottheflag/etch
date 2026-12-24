/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { transformPath } from "../../transform/matrix/apply.js";
import { composeMatrices } from "../../transform/matrix/compose.js";
import { rotation, translation } from "../../transform/matrix/create.js";
import { framed } from "./center.js";
import type { RepeatRadialOptions } from "./options.js";
import type { RepeatCopy } from "./types.js";

const DEG = Math.PI / 180;

/**
 * **Radial Repeat**: copies of a shape evenly around a circle, each turned
 * to face the centre the same way (like Illustrator's Radial Repeat). By
 * default the first copy stays exactly where the shape is.
 *
 * @throws RangeError when `count` is not a positive integer.
 */
export function repeatRadial(
	input: PathInput,
	options: RepeatRadialOptions
): RepeatCopy[] {
	const { count, rotate = true } = options;

	if (!Number.isInteger(count) || count < 1) {
		throw new RangeError(`repeatRadial: count must be a positive integer (got ${count})`);
	}

	const shape = framed(input);

	if (!shape) {
		return [];
	}

	const sc = shape.center;
	let { center, radius, startAngle } = options;

	if (!center) {
		radius ??= Math.max(shape.box.width, shape.box.height);
		startAngle ??= -90;

		// Place the ring's centre so the first copy lands on the shape.
		center = {
			x: sc.x - Math.cos(startAngle * DEG) * radius,
			y: sc.y - Math.sin(startAngle * DEG) * radius
		};
	} else {
		radius ??= Math.hypot(sc.x - center.x, sc.y - center.y);
		startAngle ??= Math.atan2(sc.y - center.y, sc.x - center.x) / DEG;
	}

	const copies: RepeatCopy[] = [];

	for (let i = 0; i < count; i++) {
		const turn = (360 * i) / count;
		const a = (startAngle + turn) * DEG;

		const to = {
			x: center.x + Math.cos(a) * radius,
			y: center.y + Math.sin(a) * radius
		};

		const matrix = composeMatrices(
			translation(to.x - sc.x, to.y - sc.y),
			rotation(rotate ? turn : 0, sc)
		);

		copies.push({
			index: i,
			matrix,
			path: transformPath(shape.path, matrix)
		});
	}

	return copies;
}
