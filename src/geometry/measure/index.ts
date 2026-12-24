/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

export { fillCurves } from "./fill-curves.js";
export { unionBox, bounds, controlBounds } from "./bounds.js";
export { curveArea, contourArea, area, orientation, centroid } from "./area.js";
export {
	pathLength,
	locationAtLength,
	curveAt,
	pointAtLength,
	tangentAtLength,
	normalAtLength,
	lengthAtLocation
} from "./length.js";
export { nearestPoint } from "./nearest.js";
export {
	WindingIndex,
	windingNumber,
	containsPoint,
	contourContains
} from "./winding.js";
export { hitStroke } from "./hit.js";
export type { NearestResult } from "./types.js";
