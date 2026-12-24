/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../../geometry/convert/to-curve-path.js";
import type { PathInput, CurvePath } from "../../../geometry/types.js";
import { warpPath } from "../../warp.js";
import { frame, toUV } from "../frame.js";
import type { PolarOptions } from "./options.js";

/**
 * Polar mapping: wrap the frame around a centre — x becomes the angle and y
 * the radius (top of the frame outermost). Turns a row into a ring, a bar
 * into an arc. {@link fromPolar} undoes it.
 */
export function polarWarp(
	input: PathInput,
	options: PolarOptions = {}
): CurvePath {
	const path = toCurvePath(input);
	const b = frame(path, options);
	const sweep = ((options.sweep ?? 360) * Math.PI) / 180;

	const r0 = options.innerRadius
		?? (options.outerRadius !== undefined
			? Math.max(0, options.outerRadius - b.height)
			: Math.max(0, b.width / Math.abs(sweep) - b.height / 2));

	const r1 = options.outerRadius ?? r0 + b.height;
	const c = options.center ?? { x: b.x + b.width / 2, y: b.y + b.height / 2 };
	const a0 = ((options.startAngle ?? -90) * Math.PI) / 180;

	return warpPath(path, p => {
		const { u, v } = toUV(b, p);
		const a = a0 + u * sweep;
		const r = r1 + (r0 - r1) * v;

		return {
			x: c.x + r * Math.cos(a),
			y: c.y + r * Math.sin(a)
		};
	}, options);
}
