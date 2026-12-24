/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * The region graph of a set of shapes: every face of their planar
 * arrangement (the regions a Shape Builder tool shows), the edges between
 * faces and the vertices where edges meet, with adjacency and the input
 * curve every edge comes from.
 */

export { regionGraph } from "./graph.js";
export { faceAt } from "./face-at.js";
export { mergeFaces } from "./merge-faces.js";
export { buildShapes } from "./build-shapes.js";
