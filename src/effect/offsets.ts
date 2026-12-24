/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { offsetPath } from "../edit/offset.js";
import { signedDistanceField } from "../geometry/compute/distance-field.js";
import type { CurvePath } from "../geometry/types.js";
import type { LineJoin } from "../stroke/types.js";
import type { Region } from "./types.js";

/**
 * Offsets of a region at growing distances (`side` −1 shrinks, +1 grows).
 * With round joins each one is taken from the previous one (offsetting by
 * disks adds up exactly, and the smaller shapes are cheaper); other joins
 * offset the region itself. An empty result ends the list.
 */
export function offsetsAt(
	region: CurvePath,
	distances: readonly number[],
	side: 1 | -1,
	join: LineJoin
): CurvePath[] {
	const out: CurvePath[] = [];
	let current = region;
	let done = 0;

	for (const d of distances) {
		if (join === "round") {
			current = d > done
				? offsetPath(current, side * (d - done), { join })
				: current;
			done = d;
		} else {
			current = d > 0 ? offsetPath(region, side * d, { join }) : region;
		}

		if (current.length === 0) {
			break;
		}

		out.push(current);
	}

	return out;
}

/**
 * How far inside a region its deepest point lies, from a coarse distance
 * field. Never more than the true depth (the field is sampled), so insets up
 * to it are never empty.
 */
export function insideDepth(region: Region): number {
	const { box } = region;
	const n = 96;
	const scale = n / Math.max(box.width, box.height);

	const field = signedDistanceField(region.path, {
		width: Math.max(2, Math.round(box.width * scale)),
		height: Math.max(2, Math.round(box.height * scale)),
		bounds: box
	});

	let deepest = 0;

	for (const v of field.data) {
		deepest = Math.min(deepest, v);
	}

	return -deepest;
}
