/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput, CurvePath } from "../../geometry/types.js";
import { warpPath } from "../warp.js";
import type { WaveOptions } from "./options.js";

/** Wave: displace the path across an axis by a sine running along it. */
export function wave(input: PathInput, options: WaveOptions): CurvePath {
	const k = (2 * Math.PI) / options.wavelength;
	const ph = ((options.phase ?? 0) * Math.PI) / 180;
	const A = options.amplitude;

	return warpPath(
		input,
		p => (options.axis === "y"
			? { x: p.x + A * Math.sin(k * p.y + ph), y: p.y }
			: { x: p.x, y: p.y + A * Math.sin(k * p.x + ph) }),
		options
	);
}
