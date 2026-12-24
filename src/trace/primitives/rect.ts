/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { orientedBoundingBox } from "../../geometry/compute/oriented-box.js";
import type { Vector } from "../../types.js";
import type { Primitive } from "../../geometry/recognize/types.js";
import { polygonArea } from "../polygon.js";
import { segmentDistance } from "./measure.js";

/**
 * The smallest rectangle around the loop, if every point is within `tol` of its
 * outline and it is filled.
 */
export function fitRect(
	points: readonly Vector[],
	tol: number
): (Primitive & { kind: "rect"; }) | null {
	const box = orientedBoundingBox(points);

	if (!box || box.width <= 2 * tol || box.height <= 2 * tol) {
		return null;
	}

	const c = box.corners;

	for (const p of points) {
		const d = Math.min(
			segmentDistance(p, c[ 0 ], c[ 1 ]),
			segmentDistance(p, c[ 1 ], c[ 2 ]),
			segmentDistance(p, c[ 2 ], c[ 3 ]),
			segmentDistance(p, c[ 3 ], c[ 0 ])
		);

		if (d > tol) {
			return null;
		}
	}

	// Points near the outline everywhere could still skip a side: the areas
	// must agree too.
	if (Math.abs(Math.abs(polygonArea(points)) - box.width * box.height) > tol * 2 * (box.width + box.height)) {
		return null;
	}

	// Report the rotation in (−45°, 45°], swapping sides as needed.
	let { width, height, rotation } = box;

	while (rotation > Math.PI / 4) {
		rotation -= Math.PI / 2;
		[ width, height ] = [ height, width ];
	}

	while (rotation <= -Math.PI / 4) {
		rotation += Math.PI / 2;
		[ width, height ] = [ height, width ];
	}

	// Snap a tiny tilt away when that moves no corner by more than a quarter of
	// the tolerance.
	if ((Math.abs(Math.sin(rotation)) * Math.hypot(
		width,
		height
	)) / 2 <= tol / 4) {
		rotation = 0;
	}

	return {
		kind: "rect",
		center: box.center,
		width,
		height,
		rotation,
		radius: 0
	};
}
