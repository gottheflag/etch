/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { OperandInput } from "../../pathfinder/types.js";
import { boxCorners, polygonCurves } from "../polygon.js";
import { extentAlong, regionOf } from "../region.js";
import { clipCells } from "../../pathfinder/operations/clip-cells.js";
import type { SplitStripesOptions } from "./options.js";
import type { StripePiece } from "./types.js";

const DEG = Math.PI / 180;

/**
 * **Split Stripes**: cut a shape into parallel stripes at any angle. Each
 * stripe is the exact part of the shape inside its band (curves and holes
 * kept); without a gap neighbouring stripes share their edges. Give
 * `count` to fit that many stripes across the shape, or `width` for stripes
 * of a fixed width (with `offset` to shift the pattern). Stripes the shape
 * does not reach are left out.
 *
 * @throws RangeError when `count` is not a positive integer, `width` is
 * not positive, `gap` is negative or the gaps leave no room.
 */
export function splitStripes(
	shape: OperandInput,
	options: SplitStripesOptions = {}
): StripePiece[] {
	const {
		count: countOption,
		width: widthOption,
		angle = 0,
		gap = 0,
		offset = 0,
		...rest
	} = options;

	if (countOption !== undefined
		&& (!Number.isInteger(countOption) || countOption < 1)) {
		throw new RangeError(`splitStripes: count must be a positive integer (got ${countOption})`);
	}

	if (widthOption !== undefined && !(widthOption > 0)) {
		throw new RangeError("splitStripes: width must be positive");
	}

	if (!(gap >= 0)) {
		throw new RangeError("splitStripes: gap must be zero or positive");
	}

	const region = regionOf(shape, rest);

	if (!region) {
		return [];
	}

	// `u` runs along the stripes, `n` across them.
	const u = {
		x: Math.cos(angle * DEG),
		y: Math.sin(angle * DEG)
	};

	const n = {
		x: -u.y,
		y: u.x
	};

	const corners = boxCorners(region.box, 1);
	const across = corners.map(p => p.x * n.x + p.y * n.y);
	const along = corners.map(p => p.x * u.x + p.y * u.y);
	const lo = Math.min(...across);
	const hi = Math.max(...across);
	const a0 = Math.min(...along);
	const a1 = Math.max(...along);

	// The region's own extent across the stripes (`lo`/`hi` are the grown
	// bounds, so the outer bands reach past the shape).
	const [ start, end ] = extentAlong(region.path, n);

	// Bands as [from, to] across the stripes.
	const bands: Array<[ number, number ]> = [];

	if (widthOption !== undefined) {
		const period = widthOption + gap;
		const first = Math.floor((lo - offset) / period);

		for (let k = first; offset + k * period < hi; k++) {
			const from = offset + k * period;

			bands.push([ from, from + widthOption ]);
		}
	} else {
		const count = countOption ?? 6;

		const width = (end - start - gap * (count - 1)) / count;

		if (!(width > 0)) {
			throw new RangeError("splitStripes: the gaps leave no room for the stripes");
		}

		for (let k = 0; k < count; k++) {
			const from = k === 0 ? lo : start + k * (width + gap);
			const to = k === count - 1 ? hi : start + k * (width + gap) + width;

			bands.push([ from, to ]);
		}
	}

	const at = (s: number, t: number) => ({
		x: u.x * s + n.x * t,
		y: u.y * s + n.y * t
	});

	const cells = bands.map(([ from, to ]) => polygonCurves([
		at(a0, from),
		at(a1, from),
		at(a1, to),
		at(a0, to)
	]));

	const pieces: StripePiece[] = [];

	clipCells(region.path, cells, rest).forEach((path, k) => {
		if (path) {
			pieces.push({
				index: pieces.length,
				from: Math.max(bands[ k ][ 0 ], start),
				to: Math.min(bands[ k ][ 1 ], end),
				path
			});
		}
	});

	return pieces;
}
