/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { delaunay } from "../../geometry/compute/delaunay.js";
import { area } from "../../geometry/measure/area.js";
import type { OperandInput } from "../../pathfinder/types.js";
import type { Vector } from "../../types.js";
import { randomPointsInside } from "../points.js";
import { boxCorners, insetConvex, polygonCurves } from "../polygon.js";
import { regionOf } from "../region.js";
import { sampleBetweenCorners } from "../sample.js";
import { clipCells } from "../../pathfinder/operations/clip-cells.js";
import type { LowPolyOptions } from "./options.js";
import type { LowPolyPiece } from "./types.js";

/**
 * **Low Poly**: cut a shape into triangles (a Delaunay triangulation of
 * random points inside it and points along its outline), the base of the
 * faceted low-poly look. Triangles are clipped exactly to the shape, so
 * the pieces fill it with no gap or overlap (unless `gap` is set); each
 * piece keeps its unclipped triangle for shading. Seeded.
 *
 * @throws RangeError when `count` is not a positive integer, `detail` is
 * not positive or `gap` is negative.
 */
export function lowPoly(
	shape: OperandInput,
	options: LowPolyOptions = {}
): LowPolyPiece[] {
	const {
		count = 30,
		detail,
		seed = 1,
		gap = 0,
		...rest
	} = options;

	if (!Number.isInteger(count) || count < 1) {
		throw new RangeError(`lowPoly: count must be a positive integer (got ${count})`);
	}

	if (detail !== undefined && !(detail > 0)) {
		throw new RangeError("lowPoly: detail must be positive");
	}

	if (!(gap >= 0)) {
		throw new RangeError("lowPoly: gap must be zero or positive");
	}

	const region = regionOf(shape, rest);

	if (!region) {
		return [];
	}

	const spacing = detail ?? Math.sqrt(Math.abs(area(region.path)) / count);

	const points: Vector[] = randomPointsInside(
		region.path,
		region.box,
		count,
		seed
	);

	// Points along the outline (corners included), so triangle edges
	// follow it; inside points too close to it would only make slivers.
	const edge: Vector[] = region.path.flatMap(contour => sampleBetweenCorners(
		contour,
		l => l / spacing
	).map(s => s.point));

	const near = spacing * 0.5;

	const kept = points.filter(p => {
		for (const q of edge) {
			if (Math.abs(q.x - p.x) < near
				&& Math.abs(q.y - p.y) < near
				&& Math.hypot(q.x - p.x, q.y - p.y) < near) {
				return false;
			}
		}

		return true;
	});

	points.length = 0;
	points.push(...kept, ...edge);

	// The frame's corners make the triangles cover the whole shape.
	points.push(...boxCorners(region.box, spacing));

	const { points: verts, triangles } = delaunay(points);

	const cells = triangles
		.map(([ a, b, c ]) => {
			const triangle: [ Vector, Vector, Vector ] = [
				verts[ a ],
				verts[ b ],
				verts[ c ]
			];

			return {
				triangle,
				polygon: insetConvex(triangle, gap / 2)
			};
		})
		.filter((cell): cell is {
			triangle: [ Vector, Vector, Vector ];
			polygon: Vector[];
		} => cell.polygon !== null);

	const pieces: LowPolyPiece[] = [];

	clipCells(
		region.path,
		cells.map(cell => polygonCurves(cell.polygon)),
		rest
	).forEach((path, k) => {
		if (path) {
			pieces.push({
				index: pieces.length,
				triangle: cells[ k ].triangle,
				path
			});
		}
	});

	return pieces;
}
