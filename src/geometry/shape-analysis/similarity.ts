/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Matrix } from "../../transform/matrix/types.js";
import { transformPath } from "../../transform/matrix/apply.js";
import type { Vector } from "../../types.js";
import { toCurvePath } from "../convert/to-curve-path.js";
import { pointAt } from "../curve/evaluate.js";
import { curveLength } from "../curve/length.js";
import { deviation } from "../deviation.js";
import { centroid, area } from "../measure/area.js";
import { fillCurves } from "../measure/fill-curves.js";
import type { PathInput, CurvePath } from "../types.js";
import { size, principalAngle } from "./frame.js";
import type { Similarity } from "./types.js";

/**
 * Whether two shapes are similar (same up to translation, rotation and
 * uniform scale, optionally mirroring) or congruent (also the same size),
 * with the transform that maps the first onto the second. Candidate
 * rotations come from principal axes and feature directions; each is
 * verified by the geometric deviation, within `tolerance` (default 1/1000
 * of the second shape's size).
 */
export function similarity(
	first: PathInput,
	second: PathInput,
	options: { tolerance?: number; allowMirror?: boolean } = {}
): Similarity {
	const a = toCurvePath(first);
	const b = toCurvePath(second);

	const identity: Matrix = {
		a: 1,
		b: 0,
		c: 0,
		d: 1,
		e: 0,
		f: 0
	};

	const empty = (p: CurvePath) => p.every(k => k.curves.length === 0);

	if (empty(a) || empty(b)) {
		const both = empty(a) && empty(b);

		return {
			transform: identity,
			scale: 1,
			mirrored: false,
			error: both ? 0 : Infinity,
			similar: both,
			congruent: both
		};
	}

	const ca = centroid(a) ?? { x: 0, y: 0 };
	const cb = centroid(b) ?? { x: 0, y: 0 };

	const measure = (p: CurvePath) => {
		const ar = Math.abs(area(p));

		if (ar > 0) {
			return Math.sqrt(ar);
		}

		return p.reduce(
			(s, k) => s + k.curves.reduce((t, c) => t + curveLength(c), 0),
			0
		);
	};

	const ma = measure(a);
	const mb = measure(b);

	// A shape with zero area and length (a lone point) is only similar to
	// another such shape.
	if (ma === 0 || mb === 0) {
		const m = {
			...identity,
			e: cb.x - ca.x,
			f: cb.y - ca.y
		};

		const same = ma === mb;

		return {
			transform: m,
			scale: 1,
			mirrored: false,
			error: same ? 0 : Infinity,
			similar: same,
			congruent: same
		};
	}

	const scale = mb / ma;
	const tol = options.tolerance ?? size(b) * 1e-3;

	// Feature directions of each shape from its centroid.
	const features = (p: CurvePath, c: Vector) => {
		const out: number[] = [
			principalAngle(p, c),
			principalAngle(p, c) + Math.PI / 2
		];

		let far = 0;
		let farAngle = 0;

		for (const k of p) {
			for (const s of k.closed ? fillCurves(k) : k.curves) {
				for (const q of [ s.p0, pointAt(s, 0.5) ]) {
					const d = Math.hypot(q.x - c.x, q.y - c.y);

					out.push(Math.atan2(q.y - c.y, q.x - c.x));

					if (d > far) {
						far = d;
						farAngle = Math.atan2(q.y - c.y, q.x - c.x);
					}
				}
			}
		}

		out.unshift(farAngle);

		return out.slice(0, 64);
	};

	const fa = features(a, ca);
	const fb = features(b, cb);
	let best: Similarity | null = null;
	const tried = new Set<string>();

	for (const mirrored of options.allowMirror === false
		? [ false ]
		: [ false, true ]) {
		// With a mirror, the first shape's feature angles flip sign.
		for (const x of fa.slice(0, 8)) {
			for (const y of fb) {
				for (const flip of [ 0, Math.PI ]) {
					const theta = (mirrored ? y + x : y - x) + flip;
					const key = `${mirrored}:${Math.round(((theta % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) * 1e6)}`;

					if (tried.has(key)) {
						continue;
					}

					tried.add(key);

					const cos = Math.cos(theta) * scale;
					const sin = Math.sin(theta) * scale;

					// x' = R S (M (x − ca)) + cb, with M the mirror about the x
					// axis.
					const m: Matrix = mirrored
						? { a: cos, b: sin, c: sin, d: -cos, e: 0, f: 0 }
						: { a: cos, b: sin, c: -sin, d: cos, e: 0, f: 0 };

					m.e = cb.x - (m.a * ca.x + m.c * ca.y);
					m.f = cb.y - (m.b * ca.x + m.d * ca.y);

					const error = deviation(
						transformPath(a, m),
						b,
						{ step: tol * 2 }
					).max;

					if (!best || error < best.error) {
						best = {
							transform: m,
							scale,
							mirrored,
							error,
							similar: false,
							congruent: false
						};
					}

					if (error <= tol * 0.01) {
						break;
					}
				}
			}
		}
	}

	const result = best!;

	result.similar = result.error <= tol;
	result.congruent = result.similar
		&& Math.abs(scale - 1) <= tol / Math.max(size(b), 1e-12);

	return result;
}
