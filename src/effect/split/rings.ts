/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import { subtract } from "../../pathfinder/operations/shape-modes.js";
import type { Operand, OperandInput } from "../../pathfinder/types.js";
import { circlePath } from "../../shape/ellipse.js";
import type { Vector } from "../../types.js";
import { insideDepth, offsetsAt } from "../offsets.js";
import { farthestDistance, regionOf } from "../region.js";
import type { Region } from "../types.js";
import { clipCells } from "../../pathfinder/operations/clip-cells.js";
import type { SplitRingsOptions } from "./options.js";
import type { RingPiece } from "./types.js";

/**
 * **Split Rings**: cut a shape into concentric rings, either circles around
 * a centre (`mode: "circle"`) or bands that follow the outline, each a
 * fixed distance further in (`mode: "contour"`). Rings are exact (curves
 * and holes kept); without a gap neighbours share their edges. Rings the
 * shape does not reach are left out.
 *
 * @throws RangeError when `count` is not a positive integer, `width` is
 * not positive or `gap` is negative.
 */
export function splitRings(
	shape: OperandInput,
	options: SplitRingsOptions = {}
): RingPiece[] {
	const {
		count: countOption,
		width: widthOption,
		mode = "circle",
		center,
		join = "round",
		gap = 0,
		...rest
	} = options;

	if (countOption !== undefined
		&& (!Number.isInteger(countOption) || countOption < 1)) {
		throw new RangeError(`splitRings: count must be a positive integer (got ${countOption})`);
	}

	if (widthOption !== undefined && !(widthOption > 0)) {
		throw new RangeError("splitRings: width must be positive");
	}

	if (!(gap >= 0)) {
		throw new RangeError("splitRings: gap must be zero or positive");
	}

	const region = regionOf(shape, rest);

	if (!region) {
		return [];
	}

	return mode === "contour"
		? contourRings(
			region,
			countOption,
			widthOption,
			gap,
			join,
			rest.tolerance
		)
		: circleRings(region, countOption, widthOption, gap, center, rest);
}

function circleRings(
	region: Region,
	countOption: number | undefined,
	widthOption: number | undefined,
	gap: number,
	center: Vector | undefined,
	options: { tolerance?: number }
): RingPiece[] {
	const { box } = region;

	const c = center ?? {
		x: box.x + box.width / 2,
		y: box.y + box.height / 2
	};

	const reach = farthestDistance(region.path, c);
	const width = widthOption ?? reach / (countOption ?? 5);

	const count = widthOption
		? Math.ceil(reach / width - 1e-9)
		: countOption ?? 5;

	const bands: Array<{ index: number; from: number; to: number }> = [];
	const cells: Array<CurvePath | Operand> = [];

	for (let i = 0; i < count; i++) {
		const from = i * width + (i > 0 ? gap / 2 : 0);
		const last = i === count - 1;

		const to = last
			? Math.max(reach, (i + 1) * width)
			: (i + 1) * width - gap / 2;

		if (!(to > from)) {
			continue;
		}

		// The last ring reaches past the shape.
		const outer = circlePath(c.x, c.y, last ? to * 1.01 + 1 : to);

		bands.push({
			index: i,
			from,
			to
		});

		cells.push(from > 0
			? {
				path: [ ...outer, ...circlePath(c.x, c.y, from) ],
				fillRule: "evenodd"
			}
			: outer);
	}

	const pieces: RingPiece[] = [];

	clipCells(region.path, cells, options).forEach((path, k) => {
		if (path) {
			pieces.push({
				...bands[ k ],
				path
			});
		}
	});

	return pieces;
}

function contourRings(
	region: Region,
	countOption: number | undefined,
	widthOption: number | undefined,
	gap: number,
	join: NonNullable<SplitRingsOptions[ "join" ]>,
	tolerance: number | undefined
): RingPiece[] {
	// Without a width, `count` rings fill the depth of the shape (the last
	// ring takes whatever the estimate leaves).
	const count = widthOption === undefined ? countOption ?? 5 : Infinity;
	const width = widthOption ?? insideDepth(region) / count;

	if (!(width > 0)) {
		return [
			{
				index: 0,
				from: 0,
				to: 0,
				path: region.path
			}
		];
	}

	const pieces: RingPiece[] = [];

	const limit = Number.isFinite(count)
		? count
		: Math.ceil(Math.min(
			region.box.width,
			region.box.height
		) / 2 / width) + 1;

	const spans: Array<[ number, number ]> = [];

	for (let i = 0; i < limit; i++) {
		spans.push([
			i * width + (i > 0 ? gap / 2 : 0),
			(i + 1) * width - gap / 2
		]);
	}

	const insets = offsetsAt(region.path, spans.flat(), -1, join);

	const at = (k: number): CurvePath => (k === 0 && spans[ 0 ][ 0 ] === 0
		? region.path
		: insets[ k ] ?? []);

	for (let i = 0; i < limit; i++) {
		const [ from, to ] = spans[ i ];
		const outer = at(2 * i);

		if (outer.length === 0) {
			break;
		}

		if (!(to > from)) {
			continue;
		}

		const inner = i === limit - 1 && Number.isFinite(count)
			? []
			: at(2 * i + 1);

		const path = inner.length > 0
			? subtract(outer, [ inner ], { tolerance })
			: outer;

		if (path.length > 0) {
			pieces.push({
				index: i,
				from,
				to,
				path
			});
		}
	}

	return pieces;
}
