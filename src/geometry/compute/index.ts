/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Computational geometry on paths and point sets: hulls, oriented bounding
 * boxes, enclosing circles, Delaunay triangulation, Voronoi cells,
 * triangulation of regions with holes, medial axis, signed distance fields,
 * closest points between paths.
 *
 * Curves enter these algorithms as polylines within `tolerance` of the
 * curve (the default is 1/10000 of the path's size); the results say so
 * where it matters. Orientation and in-circle decisions use exact
 * predicates, so degenerate input (collinear or cocircular points) is
 * handled consistently.
 */

export { polylines } from "./polylines.js";
export type { ComputeOptions } from "./options.js";
export { convexHull } from "./convex-hull.js";
export { concaveHull } from "./concave-hull.js";
export { orientedBoundingBox } from "./oriented-box.js";
export { minimumEnclosingCircle } from "./enclosing-circle.js";
export type {
	OrientedBox,
	Triangulation,
	VoronoiCell,
	MedialAxis,
	DistanceField,
	ClosestPoints
} from "./types.js";
export { delaunay } from "./delaunay.js";
export { voronoi } from "./voronoi.js";
export { triangulate } from "./triangulate.js";
export { medialAxis } from "./medial-axis.js";
export { signedDistanceField } from "./distance-field.js";
export { closestPoints } from "./closest.js";
