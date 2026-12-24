/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Warning } from "../../types.js";
import type { Attributes } from "../../xml/attribute/types.js";
import { circle } from "./circle.js";
import { ellipse } from "./ellipse.js";
import { line } from "./line.js";
import { polygon } from "./polygon.js";
import { polyline } from "./polyline.js";
import { rect } from "./rect.js";
import type { Tags } from "./types.js";

/**
 * Convert non-path SVG shapes into equivalent path `d` strings.
 * This is how we unify all shapes into the same parsing pipeline.
 *
 * Supported shapes:
 * - `rect`
 * - `circle`
 * - `ellipse`
 * - `line`
 * - `polyline`
 * - `polygon`
 *
 * @param tag Shape name
 * @param attributes Parsed attribute map
 * @param warnings Warning collector
 */
export function convertShape(
	tag: Tags,
	attributes: Attributes,
	warnings: Warning[] | null = null
): string | null {
	switch (tag) {
		case "rect":
			return rect(attributes);
		case "circle":
			return circle(attributes);
		case "ellipse":
			return ellipse(attributes);
		case "line":
			return line(attributes);
		case "polygon":
			return polygon(attributes);
		case "polyline":
			return polyline(attributes);
		default:
			warnings?.push({ code: "UNSUPPORTED_SHAPE", value: tag });

			return null;
	}
}
