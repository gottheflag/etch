/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Matrix } from "../../transform/matrix/types.js";
import { transformPath } from "../../transform/matrix/apply.js";
import type { Vector } from "../../types.js";
import { toCurvePath } from "../convert/to-curve-path.js";
import { pointAt } from "../curve/evaluate.js";
import { deviation } from "../deviation.js";
import { centroid } from "../measure/area.js";
import { fillCurves } from "../measure/fill-curves.js";
import type { PathInput } from "../types.js";
import { size, principalAngle } from "./frame.js";
import type { Symmetry, SymmetryAxis } from "./types.js";

const reflection = (c: Vector, angle: number): Matrix => {
	const cos = Math.cos(2 * angle);
	const sin = Math.sin(2 * angle);

	return {
		a: cos,
		b: sin,
		c: sin,
		d: -cos,
		e: c.x - cos * c.x - sin * c.y,
		f: c.y - sin * c.x + cos * c.y
	};
};

const rotation = (c: Vector, angle: number): Matrix => {
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);

	return {
		a: cos,
		b: sin,
		c: -sin,
		d: cos,
		e: c.x - cos * c.x + sin * c.y,
		f: c.y - sin * c.x - cos * c.y
	};
};

/**
 * Mirror and rotational symmetry of a shape, within `tolerance` (default:
 * 1/1000 of its size). Candidate axes come from the principal axes and from
 * the directions of the anchors and curve midpoints seen from the centroid;
 * each is accepted only if the mirrored shape lies within `tolerance` of
 * the original.
 */
export function symmetry(
	input: PathInput,
	options: { tolerance?: number } = {}
): Symmetry {
	const path = toCurvePath(input);
	const center = centroid(path) ?? { x: 0, y: 0 };
	const tol = options.tolerance ?? size(path) * 1e-3;
	const step = { step: tol * 2 };
	const norm = (a: number) => ((a % Math.PI) + Math.PI) % Math.PI;
	const candidates = new Set<number>();
	const add = (a: number) => candidates.add(Math.round(norm(a) * 1e9) / 1e9);
	const pa = principalAngle(path, center);

	add(pa); add(pa + Math.PI / 2);

	for (const k of path) {
		for (const s of k.closed ? fillCurves(k) : k.curves) {
			for (const p of [ s.p0, pointAt(s, 0.5) ]) {
				if (Math.hypot(p.x - center.x, p.y - center.y) > tol) {
					add(Math.atan2(p.y - center.y, p.x - center.x));
				}
			}
		}
	}

	const axes: SymmetryAxis[] = [];

	for (const angle of candidates) {
		if (axes.some(a => Math.abs(a.angle - angle) < 1e-6
			|| Math.abs(Math.abs(a.angle - angle) - Math.PI) < 1e-6)) {
			continue;
		}

		const error = deviation(
			transformPath(path, reflection(center, angle)),
			path,
			step
		).max;

		if (error <= tol) {
			axes.push({ point: center, angle, error });
		}
	}

	axes.sort((a, b) => a.angle - b.angle);

	// Rotational order: the largest n ≤ 24 whose rotation maps the shape onto
	// itself.
	let order = 1;

	for (let n = 24; n >= 2; n--) {
		if (deviation(
			transformPath(path, rotation(center, (2 * Math.PI) / n)),
			path,
			step
		).max <= tol) {
			order = n;
			break;
		}
	}

	return {
		axes,
		rotation: order,
		center
	};
}
