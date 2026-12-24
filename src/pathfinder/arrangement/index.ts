/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * The planar arrangement behind every boolean operation.
 *
 * 1. All operands are converted to closed curve contours.
 * 2. Every curve is split at every intersection (with any curve, including
 *    its own loops and curves of the same operand).
 * 3. Split points are merged into shared nodes, so pieces connect exactly,
 *    and coincident pieces (shared outlines) are kept once.
 * 4. For each piece, the set of operands that cover the region just left and
 *    just right of it is computed with exact winding numbers.
 *
 * Operations then only choose which pieces to keep (those whose two sides
 * differ under the operation) and link them into contours.
 */

export { arrange } from "./arrange.js";
