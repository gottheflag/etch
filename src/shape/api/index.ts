/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * `Shape`: generators for common shapes (the shape tools of a design app).
 * Every function returns a {@link Path} built from exact curves.
 *
 * @example
 * import { Shape } from "@gottheflag/etch";
 *
 * Shape.rect({ x: 0, y: 0, width: 100, height: 60, radius: 8 });
 * Shape.star(50, 50, 40, 18, 5);
 *
 * @module
 */

export {
	rect,
	ellipse,
	circle,
	polygon,
	star,
	spiral,
	line,
	arc
} from "./shapes.js";
export type { RectOptions } from "../options.js";
