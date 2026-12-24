/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { WindingIndex } from "../geometry/measure/winding.js";
import type { Box, CurvePath } from "../geometry/types.js";
import { createRandom } from "../math/random.js";
import type { Vector } from "../types.js";

/**
 * Up to `count` random points inside a region (uniform, by rejection in its
 * bounds). Seeded: the same seed gives the same points.
 */
export function randomPointsInside(
	region: CurvePath,
	box: Box,
	count: number,
	seed: number
): Vector[] {
	const random = createRandom(seed);
	const inside = new WindingIndex(region);
	const out: Vector[] = [];
	const tries = Math.max(100, count * 100);

	for (let i = 0; i < tries && out.length < count; i++) {
		const p = {
			x: box.x + random() * box.width,
			y: box.y + random() * box.height
		};

		if (inside.contains(p)) {
			out.push(p);
		}
	}

	return out;
}

/**
 * Evenly spread random points inside a region, no two closer than
 * `spacing` (Poisson-disk sampling, Bridson's algorithm). `density`, when
 * given, is the chance (0–1) of keeping a candidate at a point, so the
 * points thin out where it is low. Seeded.
 */
export function poissonPointsInside(
	region: CurvePath,
	box: Box,
	spacing: number,
	seed: number,
	options: {
		density?: (p: Vector) => number;
		limit?: number;
	} = {}
): Vector[] {
	const random = createRandom(seed);
	const inside = new WindingIndex(region);
	const limit = options.limit ?? 100000;
	const r = spacing;
	const cell = r / Math.SQRT2;
	const cols = Math.max(1, Math.ceil(box.width / cell));
	const rows = Math.max(1, Math.ceil(box.height / cell));
	const grid = new Int32Array(cols * rows).fill(-1);
	const all: Vector[] = [];
	const active: number[] = [];
	const k = 30;

	const gridAt = (p: Vector) => {
		const c = Math.min(
			cols - 1,
			Math.max(0, Math.floor((p.x - box.x) / cell))
		);

		const rr = Math.min(
			rows - 1,
			Math.max(0, Math.floor((p.y - box.y) / cell))
		);

		return rr * cols + c;
	};

	const fits = (p: Vector) => {
		if (p.x < box.x
			|| p.y < box.y
			|| p.x > box.x + box.width
			|| p.y > box.y + box.height) {
			return false;
		}

		const c = Math.floor((p.x - box.x) / cell);
		const rr = Math.floor((p.y - box.y) / cell);

		for (let y = Math.max(0, rr - 2); y <= Math.min(
			rows - 1,
			rr + 2
		); y++) {
			for (let x = Math.max(0, c - 2); x <= Math.min(
				cols - 1,
				c + 2
			); x++) {
				const j = grid[ y * cols + x ];

				if (j >= 0
					&& Math.hypot(all[ j ].x - p.x, all[ j ].y - p.y) < r) {
					return false;
				}
			}
		}

		return true;
	};

	const add = (p: Vector) => {
		all.push(p);
		grid[ gridAt(p) ] = all.length - 1;
		active.push(all.length - 1);
	};

	// Seed the process from several random points so separate parts of
	// the region are all reached.
	for (let i = 0; i < 200 && all.length < limit; i++) {
		const p = {
			x: box.x + random() * box.width,
			y: box.y + random() * box.height
		};

		if (fits(p)) {
			add(p);
		}
	}

	while (active.length > 0 && all.length < limit) {
		const ai = Math.floor(random() * active.length);
		const base = all[ active[ ai ] ];
		let placed = false;

		for (let t = 0; t < k; t++) {
			const a = random() * 2 * Math.PI;
			const d = r * (1 + random());

			const p = {
				x: base.x + Math.cos(a) * d,
				y: base.y + Math.sin(a) * d
			};

			if (fits(p)) {
				add(p);
				placed = true;
				break;
			}
		}

		if (!placed) {
			active[ ai ] = active[ active.length - 1 ];
			active.pop();
		}
	}

	const density = options.density;

	return all.filter(p => inside.contains(p)
		&& (!density || random() < Math.max(0, Math.min(1, density(p)))));
}
