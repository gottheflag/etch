/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Shape analysis: symmetry axes and rotational symmetry, similarity and
 * congruence between shapes. Every answer is verified by measuring the
 * geometric deviation, never assumed from a feature match.
 */

export { symmetry } from "./symmetry.js";
export { similarity } from "./similarity.js";
export type { SymmetryAxis, Symmetry, Similarity } from "./types.js";
