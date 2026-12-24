/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Path morphing and blends: turn one shape into another smoothly.
 *
 * The two shapes are matched first: outer boundaries with outer boundaries
 * and holes with holes (by position and size), contours without a partner
 * grow from or shrink to a point. Each matched pair gets the same number of
 * curves (the longest curves are split, which changes no geometry), the
 * same direction, and the starting point that best lines the anchors up.
 * The in-between shapes are then the straight interpolation of every
 * control point, so `t = 0` and `t = 1` give the inputs exactly.
 */

export { morph } from "./morph.js";
export { blend } from "./blend.js";
export type { MorphOptions } from "./options.js";
