/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Curve geometry: conversion between path formats, per-curve evaluation,
 * measurement, hit testing and intersection queries.
 */

export type {
	Curve,
	ArcInfo,
	CurveContour,
	CurvePath,
	PathInput,
	FillRule,
	Box,
	PathLocation,
	Deviation,
	ContinuityLevel,
	Joint,
	ContourRole,
	ContourNesting
} from "./types.js";
export {
	toCurvePath,
	cloneCurve,
	clonePath,
	lineCurve,
	cubicCurve,
	quadCurve,
	toPathData,
	toSegments,
	toContours
} from "./convert/index.js";
export type { ToCurveOptions, PathDataOptions } from "./convert/index.js";
export {
	pointAt,
	derivativeAt,
	secondDerivativeAt,
	curvatureAt,
	tangentAt,
	normalAt,
	splitCurve,
	subCurve,
	reverseCurve,
	curveLength,
	curveParamAtLength,
	coefficients,
	cubicRoots,
	extrema,
	curveBounds,
	curveControlBounds,
	monotoneBreaks,
	isFlat,
	isStraight,
	nearestOnCurve
} from "./curve/index.js";
export {
	fillCurves,
	unionBox,
	bounds,
	controlBounds,
	curveArea,
	contourArea,
	area,
	orientation,
	centroid,
	pathLength,
	locationAtLength,
	curveAt,
	pointAtLength,
	tangentAtLength,
	normalAtLength,
	lengthAtLocation,
	nearestPoint,
	windingNumber,
	containsPoint,
	hitStroke,
	contourContains,
	WindingIndex
} from "./measure/index.js";
export type { NearestResult } from "./measure/index.js";
export {
	intersectCurves,
	selfIntersectCurve,
	overlappingPairs,
	intersections
} from "./intersect/index.js";
export type {
	CurveHit,
	IntersectOptions,
	PathIntersection,
	IntersectionKind
} from "./intersect/index.js";
export { validatePath, repairPath } from "./validate/index.js";
export type {
	PathIssueKind,
	PathIssue,
	ValidateOptions,
	RepairResult
} from "./validate/index.js";
export {
	ellipsePoint,
	arcAt,
	arcD1,
	arcD2,
	arcCurve,
	arcCurves,
	subArc,
	reverseArc,
	transformArc,
	translateArc,
	arcAreaTerm,
	arcExtrema,
	sameEllipse,
	arcLineHits,
	MAX_ARC_SWEEP
} from "./arc/index.js";
export { deviation } from "./deviation.js";
export type { DeviationOptions, ContinuityOptions } from "./options.js";
export { recognizeArcs, recognizeShape } from "./recognize/index.js";
export type {
	RecognizeArcsOptions,
	Primitive,
	RecognizeShapeOptions
} from "./recognize/index.js";
export { continuity } from "./continuity.js";
export { nesting } from "./nesting.js";
export {
	polylines,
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
	ComputeOptions,
	OrientedBox,
	Triangulation,
	VoronoiCell,
	MedialAxis,
	DistanceField,
	ClosestPoints
} from "./compute/index.js";
export { symmetry, similarity } from "./shape-analysis/index.js";
export type {
	SymmetryAxis,
	Symmetry,
	Similarity
} from "./shape-analysis/index.js";
