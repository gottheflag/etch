/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Warning } from "../types.js";
import { convertShape } from "./elements/convert.js";
import { parseAttributes } from "../xml/attribute/parse.js";
import type { Draw } from "./types.js";

/** Shape elements with drawable geometry (the tag name is group 1). */
const SHAPE_RE = /<(path|rect|circle|ellipse|line|polyline|polygon)\b[^>]*>/gis;

/**
 * Extracts all drawable SVG paths from a valid SVG content.
 *
 * ### Supports:
 * - `<path d="...">`
 * - basic shapes (`rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`)
 *   which are converted to an equivalent drawable path.
 *
 * @internal
 */
export class Extractor {
	/**
	 * Extract all draw strings from raw SVG.
	 *
	 * @param content SVG content.
	 * @param warnings collector for non-fatal parsing issues.
	 * @returns One entry per drawable element, in document order.
	 */
	static extractDraws(
		content: string,
		warnings: Warning[] | null = null
	): Draw[] {
		const draws: Draw[] = [];

		for (const m of content.matchAll(SHAPE_RE)) {
			const tag = m[ 0 ];
			const name = m[ 1 ].toLowerCase();
			const attrs = parseAttributes(tag);

			if (name === "path") {
				const d = attrs.find(attr => attr.name === "d")?.value?.trim();

				if (d) {
					draws.push({ draw: d });
				} else {
					warnings?.push({ code: "MALFORMED_PATH", tag });
				}

				continue;
			}

			// Basic shapes become path data
			// (`<rect … width="100" height="100">` → `M0 0h100v100…`).
			const d = convertShape(name as any, attrs, warnings);

			if (d) {
				draws.push({ draw: d });
			}
		}

		if (draws.length === 0) {
			warnings?.push({ code: "NO_PATHS" });
		}

		return draws;
	}
}
