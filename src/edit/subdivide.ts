/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { isFlat } from "../geometry/curve/flatness.js";
import { curveLength } from "../geometry/curve/length.js";
import { splitCurve } from "../geometry/curve/split.js";
import { tangentAt } from "../geometry/curve/evaluate.js";
import type { PathInput, CurvePath, Curve } from "../geometry/types.js";
import type { SubdivideOptions } from "./options.js";

/**
 * Split curves where needed (Adaptive Subdivision): until every piece is
 * flatter than `tolerance`, turns less than `maxAngle` and is shorter than
 * `maxLength`. Pieces are exact parts of the original curves (arcs stay
 * arcs), so the outline does not change.
 */
export function subdivide(
	input: PathInput,
	options: SubdivideOptions = {}
): CurvePath {
	const cosMax = Math.cos(((options.maxAngle ?? 30) * Math.PI) / 180);

	const ok = (c: Curve) => {
		if (c.line) {
			return options.maxLength === undefined
				|| curveLength(c) <= options.maxLength;
		}

		if (options.tolerance !== undefined && !isFlat(c, options.tolerance)) {
			return false;
		}

		if (options.maxLength !== undefined
			&& curveLength(c) > options.maxLength) {
			return false;
		}

		const a = tangentAt(c, 0);
		const b = tangentAt(c, 0.5);
		const d = tangentAt(c, 1);

		return a.x * b.x + a.y * b.y >= cosMax
			&& b.x * d.x + b.y * d.y >= cosMax
			&& a.x * d.x + a.y * d.y >= cosMax;
	};

	const split = (c: Curve, depth: number, out: Curve[]) => {
		if (depth >= 20 || ok(c)) {
			out.push(c);

			return;
		}

		const [ a, b ] = splitCurve(c, 0.5);

		split(a, depth + 1, out);
		split(b, depth + 1, out);
	};

	return toCurvePath(input).map(c => {
		const curves: Curve[] = [];

		for (const s of c.curves) {
			split(s, 0, curves);
		}

		return {
			start: c.start,
			curves,
			closed: c.closed
		};
	});
}
