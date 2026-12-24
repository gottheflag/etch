/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Curve, CurvePath } from "../types.js";
import { dist } from "../../math/vector.js";

export const finite = (p: Vector) => Number.isFinite(p.x)
	&& Number.isFinite(p.y);

export const curveFinite = (c: Curve) => finite(c.p0)
	&& finite(c.p1)
	&& finite(c.p2)
	&& finite(c.p3);

export function defaultTolerance(path: CurvePath): number {
	let m = 1;

	for (const c of path) {
		for (const s of c.curves) {
			for (const p of [ s.p0, s.p1, s.p2, s.p3 ]) {
				if (finite(p)) {
					m = Math.max(m, Math.abs(p.x), Math.abs(p.y));
				}
			}
		}
	}

	return m * 1e-9;
}

export function validArc(c: Curve): boolean {
	const a = c.arc;

	if (!a) {
		return true;
	}

	return a.rx > 0
		&& a.ry > 0
		&& Number.isFinite(a.rx)
		&& Number.isFinite(a.ry)
		&& finite(a.center)
		&& Number.isFinite(a.rotation)
		&& Number.isFinite(a.start)
		&& Number.isFinite(a.sweep)
		&& Math.abs(a.sweep) <= Math.PI / 2 + 1e-9;
}

export function isPoint(c: Curve, tol: number): boolean {
	return dist(c.p0, c.p3) <= tol
		&& dist(c.p0, c.p1) <= tol
		&& dist(c.p0, c.p2) <= tol;
}
