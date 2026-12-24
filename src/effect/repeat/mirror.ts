/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { transformPath } from "../../transform/matrix/apply.js";
import { identityMatrix } from "../../transform/matrix/create.js";
import type { Matrix } from "../../transform/matrix/types.js";
import { framed } from "./center.js";
import type { RepeatMirrorOptions } from "./options.js";
import type { RepeatCopy } from "./types.js";

const DEG = Math.PI / 180;

/**
 * **Mirror Repeat**: the shape and its mirror image across a line
 * (vertical, along the shape's right edge, by default), for symmetric
 * designs drawn from one half.
 */
export function repeatMirror(
	input: PathInput,
	options: RepeatMirrorOptions = {}
): RepeatCopy[] {
	const shape = framed(input);

	if (!shape) {
		return [];
	}

	const angle = (options.axis?.angle ?? 90) * DEG;

	const p = options.axis?.point ?? {
		x: shape.box.x + shape.box.width,
		y: shape.center.y
	};

	// Reflection across the line through `p` at `angle`.
	const cos2 = Math.cos(2 * angle);
	const sin2 = Math.sin(2 * angle);
	const snap = (v: number) => (Math.abs(v) < 1e-15 ? 0 : v);
	const a = snap(cos2);
	const b = snap(sin2);

	const matrix: Matrix = {
		a,
		b,
		c: b,
		d: -a,
		e: p.x - (a * p.x + b * p.y),
		f: p.y - (b * p.x - a * p.y)
	};

	return [
		{
			index: 0,
			matrix: identityMatrix(),
			path: shape.path
		},
		{
			index: 1,
			matrix,
			path: transformPath(shape.path, matrix)
		}
	];
}
