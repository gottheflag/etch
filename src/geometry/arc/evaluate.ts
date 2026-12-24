/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { ArcInfo } from "../types.js";

/** Point of the arc at angle `θ`. */
export function ellipsePoint(a: ArcInfo, theta: number): Vector {
	const cr = Math.cos(a.rotation);
	const sr = Math.sin(a.rotation);
	const x = a.rx * Math.cos(theta);
	const y = a.ry * Math.sin(theta);

	return {
		x: a.center.x + cr * x - sr * y,
		y: a.center.y + sr * x + cr * y
	};
}

/** Point at parameter `t` (`θ = start + t · sweep`). */
export function arcAt(a: ArcInfo, t: number): Vector {
	return ellipsePoint(a, a.start + t * a.sweep);
}

/** First derivative with respect to `t`. */
export function arcD1(a: ArcInfo, t: number): Vector {
	const th = a.start + t * a.sweep;
	const cr = Math.cos(a.rotation);
	const sr = Math.sin(a.rotation);
	const x = -a.rx * Math.sin(th) * a.sweep;
	const y = a.ry * Math.cos(th) * a.sweep;

	return {
		x: cr * x - sr * y,
		y: sr * x + cr * y
	};
}

/** Second derivative with respect to `t`. */
export function arcD2(a: ArcInfo, t: number): Vector {
	const th = a.start + t * a.sweep;
	const s2 = a.sweep * a.sweep;
	const cr = Math.cos(a.rotation);
	const sr = Math.sin(a.rotation);
	const x = -a.rx * Math.cos(th) * s2;
	const y = -a.ry * Math.sin(th) * s2;

	return {
		x: cr * x - sr * y,
		y: sr * x + cr * y
	};
}
