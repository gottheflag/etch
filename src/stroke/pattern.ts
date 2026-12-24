/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import { curveLength } from "../geometry/curve/length.js";
import type { PathInput, CurvePath } from "../geometry/types.js";
import type { Matrix } from "../transform/matrix/types.js";
import { transformPath } from "../transform/matrix/apply.js";
import { warpPath } from "../transform/warp.js";
import type { Vector } from "../types.js";
import { boundsOf, frameAlong } from "./frame-along.js";
import type { PatternOptions } from "./options.js";
import { left } from "./variable/geometry.js";
import { addScaled } from "../math/vector.js";

/** Repeat a tile along each subpath (Pattern Along Path). */
export function patternAlongPath(
	input: PathInput,
	tile: PathInput,
	options: PatternOptions = {}
): CurvePath {
	const shape = toCurvePath(tile);
	const box = boundsOf(shape);

	if (!box || box.width === 0) {
		return [];
	}

	const k = options.scale ?? 1;
	const gap0 = options.gap ?? 0;
	const fit = options.fit ?? "space";
	const tw = box.width * k;
	const cx = box.x + box.width / 2;
	const cy = box.y + box.height / 2;
	const out: CurvePath = [];

	for (const c of toCurvePath(input)) {
		const curves = c.closed ? fillCurves(c) : c.curves;
		const total = curves.reduce((s, x) => s + curveLength(x), 0);

		if (!(total > 0)) {
			continue;
		}

		const slots = c.closed
			? total / (tw + gap0)
			: (total + gap0) / (tw + gap0);

		let count = Math.max(1, Math.floor(slots + 1e-9));
		let gap = gap0;
		let stretch = 1;

		if (fit === "space") {
			gap = count > (c.closed ? 0 : 1)
				? (c.closed
					? total / count - tw
					: (total - count * tw) / (count - 1))
				: 0;
		}

		if (fit === "stretch") {
			stretch = c.closed
				? total / count / (tw + gap0)
				: (total + gap0) / count / (tw + gap0);
		}

		if (fit === "space" && !c.closed && count === 1) {
			gap = 0;
		}

		const step = (tw * stretch + gap * (fit === "stretch" ? stretch : 1));
		const frame = frameAlong(c);

		for (let i = 0; i < count; i++) {
			const start = i * step;
			const w = tw * stretch;

			if (!c.closed && start + w > total + 1e-9 * total) {
				count = i;
				break;
			}

			if (options.bend) {
				const map = (q: Vector): Vector => {
					const f = frame((start + (q.x - box.x) * k * stretch) / total);

					return addScaled(
						f.p,
						left(f.t),
						(cy - q.y) * k + (options.offset ?? 0)
					);
				};

				out.push(...warpPath(
					shape,
					map,
					{
						tolerance: options.tolerance
							?? ((box.height * k) / 500 || 1e-3)
					}
				));
				continue;
			}

			const f = frame((start + w / 2) / total);
			const t = options.rotate === false ? { x: 1, y: 0 } : f.t;
			const n = left(t);
			const origin = addScaled(f.p, n, options.offset ?? 0);

			// Tile x along t, tile y (down) towards the right side, about the
			// tile's centre.
			const m: Matrix = {
				a: t.x * k * stretch,
				b: t.y * k * stretch,
				c: -n.x * k,
				d: -n.y * k,
				e: 0,
				f: 0
			}; // −n: right

			m.e = origin.x - (m.a * cx + m.c * cy);
			m.f = origin.y - (m.b * cx + m.d * cy);
			out.push(...transformPath(shape, m));
		}
	}

	return out;
}
