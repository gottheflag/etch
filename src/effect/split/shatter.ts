/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { voronoi } from "../../geometry/compute/voronoi.js";
import { WindingIndex } from "../../geometry/measure/winding.js";
import type { OperandInput } from "../../pathfinder/types.js";
import type { Vector } from "../../types.js";
import { randomPointsInside } from "../points.js";
import { insetConvex, polygonCentroid, polygonCurves } from "../polygon.js";
import { regionOf } from "../region.js";
import { clipCells } from "../../pathfinder/operations/clip-cells.js";
import type { ShatterOptions } from "./options.js";
import type { ShatterPiece } from "./types.js";

/**
 * **Shatter**: break a shape into pieces like glass, one Voronoi cell
 * around each of a set of sites. Random sites are seeded (the same seed
 * gives the same pieces) and relaxed so pieces come out of similar size;
 * pass `sites` to place them yourself. Pieces are exact (curves and holes
 * kept); without a gap neighbours share their edges.
 *
 * @throws RangeError when `count` is not a positive integer or `gap` is
 * negative.
 */
export function shatter(
	shape: OperandInput,
	options: ShatterOptions = {}
): ShatterPiece[] {
	const {
		count = 12,
		seed = 1,
		relax = 2,
		sites: given,
		gap = 0,
		...rest
	} = options;

	if (!Number.isInteger(count) || count < 1) {
		throw new RangeError(`shatter: count must be a positive integer (got ${count})`);
	}

	if (!(gap >= 0)) {
		throw new RangeError("shatter: gap must be zero or positive");
	}

	const region = regionOf(shape, rest);

	if (!region) {
		return [];
	}

	const { box } = region;
	const margin = Math.max(box.width, box.height) * 0.05 + 1;

	const frame = {
		x: box.x - margin,
		y: box.y - margin,
		width: box.width + 2 * margin,
		height: box.height + 2 * margin
	};

	let sites: Vector[] = unique(given
		? given.slice()
		: randomPointsInside(region.path, box, count, seed));

	if (!given && sites.length > 1) {
		const inside = new WindingIndex(region.path);

		// Lloyd relaxation: move each site to its cell's centre (only when
		// that stays inside the shape).
		for (let round = 0; round < relax; round++) {
			const cells = voronoi(sites, { bounds: frame });

			sites = unique(cells.map(cell => {
				const c = polygonCentroid(cell.polygon);

				return inside.contains(c) ? c : sites[ cell.site ];
			}));
		}
	}

	if (sites.length === 0) {
		return [];
	}

	if (sites.length === 1) {
		return [
			{
				index: 0,
				site: sites[ 0 ],
				path: region.path
			}
		];
	}

	const cells = voronoi(sites, { bounds: frame })
		.map(cell => ({
			site: cell.site,
			polygon: insetConvex(cell.polygon, gap / 2)
		}))
		.filter((cell): cell is {
			site: number;
			polygon: Vector[];
		} => cell.polygon !== null);

	const pieces: ShatterPiece[] = [];

	clipCells(
		region.path,
		cells.map(cell => polygonCurves(cell.polygon)),
		rest
	).forEach((path, k) => {
		if (path) {
			pieces.push({
				index: cells[ k ].site,
				site: sites[ cells[ k ].site ],
				path
			});
		}
	});

	return pieces;
}

/** Sites without exact duplicates (so cell indices match the sites). */
function unique(points: Vector[]): Vector[] {
	const seen = new Set<string>();

	return points.filter(p => {
		const key = `${p.x},${p.y}`;

		if (seen.has(key)) {
			return false;
		}

		seen.add(key);

		return true;
	});
}
