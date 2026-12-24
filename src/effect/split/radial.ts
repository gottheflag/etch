/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { OperandInput } from "../../pathfinder/types.js";
import type { Vector } from "../../types.js";
import { polygonCurves } from "../polygon.js";
import { farthestDistance, regionOf } from "../region.js";
import { clipCells } from "../../pathfinder/operations/clip-cells.js";
import type { SplitRadialOptions } from "./options.js";
import type { RadialPiece } from "./types.js";

const DEG = Math.PI / 180;

/**
 * **Split Radial**: cut a shape into slices around a centre, like a pie.
 * Each slice is the exact part of the shape between two cuts (curves and
 * holes kept); without a gap neighbouring slices share their edges. With a
 * gap, the two sides of each cut move apart by the gap, so the space
 * between slices has a constant width. Slices the shape does not reach are
 * left out.
 *
 * @throws RangeError when `count` is not a positive integer or `gap` is
 * negative.
 */
export function splitRadial(
	shape: OperandInput,
	options: SplitRadialOptions
): RadialPiece[] {
	const { count, center, startAngle = -90, gap = 0, ...rest } = options;

	if (!Number.isInteger(count) || count < 1) {
		throw new RangeError(`splitRadial: count must be a positive integer (got ${count})`);
	}

	if (!(gap >= 0)) {
		throw new RangeError("splitRadial: gap must be zero or positive");
	}

	const region = regionOf(shape, rest);

	if (!region) {
		return [];
	}

	const { box } = region;

	const c = center ?? {
		x: box.x + box.width / 2,
		y: box.y + box.height / 2
	};

	if (count === 1) {
		return [
			{
				index: 0,
				startAngle,
				endAngle: startAngle + 360,
				path: region.path
			}
		];
	}

	// Far enough that every wedge covers the whole shape out there.
	const reach = farthestDistance(region.path, c);
	const step = 360 / count;

	const angles = Array.from(
		{ length: count },
		(_, i) => startAngle + i * step
	);

	const cells = angles.map(a0 => polygonCurves(wedgePolygon(
		c,
		a0 * DEG,
		(a0 + step) * DEG,
		gap / 2,
		reach
	)));

	const pieces: RadialPiece[] = [];

	clipCells(region.path, cells, rest).forEach((path, i) => {
		if (path) {
			pieces.push({
				index: i,
				startAngle: angles[ i ],
				endAngle: angles[ i ] + step,
				path
			});
		}
	});

	return pieces;
}

/**
 * The wedge between angles `a0` and `a1` (radians, `a1 - a0 < π` or a half
 * turn), with each side moved `half` into the wedge. It reaches past
 * `reach` from the centre.
 */
function wedgePolygon(
	c: Vector,
	a0: number,
	a1: number,
	half: number,
	reach: number
): Vector[] {
	const span = a1 - a0;
	const mid = (a0 + a1) / 2;

	// The two moved sides meet on the bisector.
	const apexDistance = half > 0 ? half / Math.sin(span / 2) : 0;

	const apex = {
		x: c.x + Math.cos(mid) * apexDistance,
		y: c.y + Math.sin(mid) * apexDistance
	};

	const far = 2 * (reach + apexDistance) + 1;
	const points: Vector[] = [ apex ];

	// Points along each moved side, then around the far arc (chords of at
	// most 60° stay further out than `reach`).
	const side = (a: number, sign: number): Vector => ({
		x: c.x + Math.cos(a) * far - Math.sin(a) * half * sign,
		y: c.y + Math.sin(a) * far + Math.cos(a) * half * sign
	});

	points.push(side(a0, 1));

	const steps = Math.max(1, Math.ceil(span / (Math.PI / 3)));

	for (let k = 1; k < steps; k++) {
		const a = a0 + (span * k) / steps;

		points.push({
			x: c.x + Math.cos(a) * far * 1.2,
			y: c.y + Math.sin(a) * far * 1.2
		});
	}

	points.push(side(a1, -1));

	return points;
}
