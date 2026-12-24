/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { pointAt, tangentAt } from "../curve/evaluate.js";
import { curveLength, curveParamAtLength } from "../curve/length.js";
import type { PathInput, PathLocation, Curve } from "../types.js";
import { asPath } from "./fill-curves.js";

/**
 * Total arc length of all curves (closing lines of closed contours included).
 */
export function pathLength(input: PathInput): number {
	let l = 0;

	for (const c of asPath(input)) {
		for (const s of c.curves) {
			l += curveLength(s);
		}
	}

	return l;
}

/**
 * Location (contour, curve, t) at arc length `s` along the whole path
 * (clamped).
 */
export function locationAtLength(
	input: PathInput,
	s: number
): PathLocation | null {
	const path = asPath(input);
	let rest = Math.max(0, s);
	let lastLoc: PathLocation | null = null;

	for (let ci = 0; ci < path.length; ci++) {
		const curves = path[ ci ].curves;

		for (let i = 0; i < curves.length; i++) {
			const l = curveLength(curves[ i ]);

			if (rest <= l) {
				return {
					contour: ci,
					curve: i,
					t: curveParamAtLength(curves[ i ], rest)
				};
			}

			rest -= l;
			lastLoc = {
				contour: ci,
				curve: i,
				t: 1
			};
		}
	}

	return lastLoc;
}

/** Resolve a location to its curve. */
export function curveAt(
	input: PathInput,
	loc: PathLocation
): Curve | undefined {
	return asPath(input)[ loc.contour ]?.curves[ loc.curve ];
}

/** Point at arc length `s` along the path. */
export function pointAtLength(input: PathInput, s: number): Vector | null {
	const path = asPath(input);
	const loc = locationAtLength(path, s);

	return loc ? pointAt(path[ loc.contour ].curves[ loc.curve ], loc.t) : null;
}

/** Unit tangent at arc length `s`. */
export function tangentAtLength(input: PathInput, s: number): Vector | null {
	const path = asPath(input);
	const loc = locationAtLength(path, s);

	return loc
		? tangentAt(path[ loc.contour ].curves[ loc.curve ], loc.t)
		: null;
}

/** Unit left normal at arc length `s`. */
export function normalAtLength(input: PathInput, s: number): Vector | null {
	const t = tangentAtLength(input, s);

	return t ? { x: -t.y, y: t.x } : null;
}

/** Arc length from the start of the path to a location. */
export function lengthAtLocation(input: PathInput, loc: PathLocation): number {
	const path = asPath(input);
	let l = 0;

	for (let ci = 0; ci < loc.contour; ci++) {
		for (const s of path[ ci ].curves) {
			l += curveLength(s);
		}
	}

	const curves = path[ loc.contour ]?.curves ?? [];

	for (let i = 0; i < loc.curve && i < curves.length; i++) {
		l += curveLength(curves[ i ]);
	}

	if (curves[ loc.curve ]) {
		l += curveLength(curves[ loc.curve ], 0, loc.t);
	}

	return l;
}
