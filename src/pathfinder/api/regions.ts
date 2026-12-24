/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Path } from "../../path/path.js";
import { boundaries as boundariesCurves } from "../operations/boundaries.js";
import type { PathfinderOptions } from "../options.js";
import { buildShapes } from "../regions/build-shapes.js";
import { faceAt as faceAtGraph } from "../regions/face-at.js";
import { regionGraph } from "../regions/graph.js";
import { mergeFaces } from "../regions/merge-faces.js";
import type { OperandInput } from "../types.js";
import type { Regions } from "./types.js";

/**
 * The region graph (**Shape Builder** model) of a set of shapes: every face
 * their outlines bound — including where one shape overlaps itself — with
 * the operands covering it, its neighbours and the edges around it; every
 * edge with the faces on both sides and the input curve it lies on.
 * Faces share their edges exactly.
 *
 * @example
 * ```ts
 * const r = Pathfinder.regions([ a, b, c ]);
 * const hovered = r.faceAt(pointer);
 * const [ merged, ...rest ] = r.build({ merge: [ dragged ], remove: altClicked });
 * ```
 */
export function regions(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): Regions {
	const graph = regionGraph(operands, options);

	return {
		vertices: graph.vertices,
		edges: graph.edges,
		faces: graph.faces.map(f => ({ ...f, path: Path.fromCurves(f.path) })),
		report: graph.report,
		faceAt: point => faceAtGraph(graph, point),
		merge: faces => Path.fromCurves(mergeFaces(graph, faces)),
		build: o => buildShapes(graph, o).map(s => ({
			...s,
			path: Path.fromCurves(s.path)
		}))
	};
}

/**
 * **Boundary Extraction**: the filled shape of a path (any fill rule, any
 * crossings) as separate regions, each with its outer boundary and holes,
 * largest first.
 */
export function boundaries(
	path: OperandInput,
	options: PathfinderOptions = {}
): Array<{ outer: Path; holes: Path[]; path: Path; area: number }> {
	return boundariesCurves(path, options).map(b => ({
		outer: Path.fromCurves([ b.outer ]),
		holes: b.holes.map(h => Path.fromCurves([ h ])),
		path: Path.fromCurves([
			b.outer,
			...b.holes
		]),
		area: b.area
	}));
}
