/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import type { Vector } from "../../types.js";
import { type FitOptions } from "../fit/options.js";
import { autoSmooth as autoSmoothCurves } from "../auto-smooth.js";
import { fair as fairCurves } from "../fair.js";
import { fitCurve } from "../fit/curve.js";
import type {
	SmoothOptions,
	AutoSmoothOptions,
	ReconstructOptions,
	SubdivideOptions,
	FairOptions
} from "../options.js";
import { reconstruct as reconstructCurves } from "../reconstruct.js";
import { smoothJoints } from "../smooth.js";
import { subdivide as subdivideCurves } from "../subdivide.js";

/**
 * Smooth the joints between curves to G1 (one tangent) or G2 (matching
 * curvature too); corners, lines and arcs are kept. With `tolerance`, a
 * joint is only changed if the outline moves less than that.
 */
export function smooth(path: PathInput, options: SmoothOptions = {}): Path {
	return Path.fromCurves(smoothJoints(path, options));
}

/**
 * A smooth curve through sampled points, keeping sharp turns as corners (pencil
 * tool, tracing).
 */
export function fit(points: readonly Vector[], options: FitOptions = {}): Path {
	return Path.fromCurves([ fitCurve(points, options) ]);
}

/**
 * Set handles automatically for a smooth path through the anchors (Auto
 * Smooth).
 */
export function autoSmooth(
	path: PathInput,
	options: AutoSmoothOptions = {}
): Path {
	return Path.fromCurves(autoSmoothCurves(path, options));
}

/**
 * Rebuild a fragmented path: chain pieces whose ends meet, close loops, repair
 * and clean.
 */
export function reconstruct(
	path: PathInput,
	options: ReconstructOptions = {}
): Path {
	return Path.fromCurves(reconstructCurves(path, options));
}

/**
 * Split curves until flat, short and gently turning enough; the outline does
 * not change.
 */
export function subdivide(
	path: PathInput,
	options: SubdivideOptions = {}
): Path {
	return Path.fromCurves(subdivideCurves(path, options));
}

/** Even out the curvature within `tolerance` (Curve Fairing). */
export function fair(path: PathInput, options: FairOptions = {}): Path {
	return Path.fromCurves(fairCurves(path, options));
}
