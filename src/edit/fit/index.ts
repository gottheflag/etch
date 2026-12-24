/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Least-squares cubic fitting (Schneider, "An Algorithm for Automatically
 * Fitting Digitized Curves", Graphics Gems 1990), used by the pencil tool,
 * path simplification and anchor removal.
 */

export { fitCurve } from "./curve.js";
export { fitWithTangents } from "./tangents.js";
export { fitSingleCubic } from "./single.js";
export type { FitOptions } from "./options.js";
