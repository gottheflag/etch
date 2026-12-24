/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { pointAt } from "../../geometry/curve/evaluate.js";
import { clipCells } from "../../pathfinder/operations/clip-cells.js";
import { subtract } from "../../pathfinder/operations/shape-modes.js";
import type { OperandInput } from "../../pathfinder/types.js";
import { regionOf } from "../region.js";
import type { ExtrudeOptions } from "./options.js";
import { outlineRibbons, sweepRegion, translatePath } from "./sweep-region.js";
import type { Extrusion } from "./types.js";

const DEG = Math.PI / 180;

/**
 * **Extrude**: push a shape back along `angle` by `depth` for a 3D look
 * (oblique projection). Returns the front face, the back face, the whole
 * body behind the front, and the side walls in painting order, so each
 * wall can get its own shade. All parts are exact.
 *
 * @throws RangeError when `depth` is negative.
 */
export function extrude(
	shape: OperandInput,
	options: ExtrudeOptions
): Extrusion | null {
	const { depth, angle = 45, ...rest } = options;

	if (!(depth >= 0)) {
		throw new RangeError("extrude: depth must be zero or positive");
	}

	const region = regionOf(shape, rest);

	if (!region) {
		return null;
	}

	const v = {
		x: Math.cos(angle * DEG) * depth,
		y: Math.sin(angle * DEG) * depth
	};

	const front = region.path;
	const opts = { tolerance: rest.tolerance };

	if (depth === 0) {
		return {
			front,
			back: front,
			body: [],
			sides: []
		};
	}

	const body = subtract(sweepRegion(front, v, rest), [ front ], opts);

	// A wall whose outline lies further along `v` is nearer the viewer, so
	// it is painted later.
	const key = (ribbon: (typeof walls)[ number ]) => {
		const p = pointAt(ribbon[ 0 ].curves[ 0 ], 0.5);

		return p.x * v.x + p.y * v.y;
	};

	const walls = outlineRibbons(front, v)
		.slice()
		.sort((a, b) => key(a) - key(b));

	// Every wall minus the front, from one arrangement.
	const sides = clipCells(front, walls, {
		tolerance: rest.tolerance,
		mode: "outside"
	}).filter((side): side is NonNullable<typeof side> => side !== null);

	return {
		front,
		back: translatePath(front, v),
		body,
		sides
	};
}
