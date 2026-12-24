/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Box, PathInput } from "../types.js";

export type Points = PathInput | readonly Vector[];

/** Result of {@link closestPoints}. */
export interface ClosestPoints {
	distance: number;
	/** Point on the first path. */
	a: Vector;
	/** Point on the second path. */
	b: Vector;
}

/** A triangulation: points and triangles as index triples. */
export interface Triangulation {
	points: Vector[];
	/**
	 * Triangles, each in the positive orientation of `area()` (clockwise on
	 * screen).
	 */
	triangles: Array<[ number, number, number ]>;
}

/** A sampled signed distance field (see {@link signedDistanceField}). */
export interface DistanceField {
	/** Row-major distances: negative inside the shape, positive outside. */
	data: Float32Array;
	width: number;
	height: number;
	/** The area covered; sample (i, j) is at the centre of its cell. */
	bounds: Box;
}

/** A rectangle at any angle. */
export interface OrientedBox {
	center: Vector;
	width: number;
	height: number;
	/** Angle of the `width` side, radians. */
	rotation: number;
	/** The four corners. */
	corners: [ Vector, Vector, Vector, Vector ];
}

/** The medial axis (see {@link medialAxis}). */
export interface MedialAxis {
	/** Axis vertices with the radius of the largest inscribed circle there. */
	vertices: Array<{ point: Vector; radius: number }>;
	/** Edges between vertices. */
	edges: Array<[ number, number ]>;
}

/** A Voronoi cell (see {@link voronoi}). */
export interface VoronoiCell {
	/** Index of the site. */
	site: number;
	/** The cell polygon, clipped to the bounds. */
	polygon: Vector[];
	/** Sites of the neighbouring cells. */
	neighbors: number[];
}
