/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Parametric shape generators: rectangles with per-corner radii, ellipses,
 * polygons, stars, spirals, lines and arcs.
 */

export { rectPath } from "./rect.js";
export { ellipsePath, circlePath } from "./ellipse.js";
export { polygonPath } from "./polygon.js";
export { starPath } from "./star.js";
export { spiralPath } from "./spiral.js";
export { linePath } from "./line.js";
export { arcPath } from "./arc.js";
export type { RectOptions } from "./options.js";
