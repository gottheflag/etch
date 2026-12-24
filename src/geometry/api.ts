/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Geometry: measurements and queries on paths.
 *
 * Every function takes any path input (a `Path`, path data, segments,
 * contours or curves).
 *
 * @example
 * import { Geometry, Path } from "@gottheflag/etch";
 *
 * const path = Path.parse("M0 0 H100 V100 H0 Z");
 * Geometry.bounds(path); // { x: 0, y: 0, width: 100, height: 100 }
 * Geometry.area(path);   // 10000
 * Geometry.contains(path, { x: 50, y: 50 }); // true
 *
 * @module
 */

export {
	bounds,
	controlBounds,
	area,
	centroid,
	pathLength as length,
	pointAtLength,
	tangentAtLength,
	normalAtLength,
	locationAtLength,
	lengthAtLocation,
	curveAt,
	nearestPoint as nearest,
	containsPoint as contains,
	hitStroke,
	windingNumber as winding
} from "./measure/index.js";
export type { NearestResult } from "./measure/index.js";
export { intersections } from "./intersect/index.js";
export type {
	IntersectionKind,
	IntersectOptions,
	PathIntersection
} from "./intersect/index.js";
export { validatePath as validate } from "./validate/index.js";
export type {
	PathIssue,
	PathIssueKind,
	ValidateOptions
} from "./validate/index.js";
export { deviation } from "./deviation.js";
export { continuity } from "./continuity.js";
export { nesting } from "./nesting.js";
export { recognizeShape as recognize } from "./recognize/index.js";
export type { Primitive, RecognizeShapeOptions } from "./recognize/index.js";
export {
	convexHull,
	concaveHull,
	orientedBoundingBox,
	minimumEnclosingCircle,
	delaunay,
	voronoi,
	triangulate,
	medialAxis,
	signedDistanceField,
	closestPoints
} from "./compute/index.js";
export type {
	ClosestPoints,
	ComputeOptions,
	DistanceField,
	MedialAxis,
	OrientedBox,
	Triangulation,
	VoronoiCell
} from "./compute/index.js";
export { symmetry, similarity } from "./shape-analysis/index.js";
export type {
	Similarity,
	Symmetry,
	SymmetryAxis
} from "./shape-analysis/index.js";
export type {
	ArcInfo,
	Box,
	Curve,
	CurveContour,
	CurvePath,
	FillRule,
	PathInput,
	PathLocation,
	Deviation,
	ContinuityLevel,
	Joint,
	ContourNesting,
	ContourRole
} from "./types.js";
export type { DeviationOptions, ContinuityOptions } from "./options.js";
