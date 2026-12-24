/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { convertShape } from "../svg/elements/convert.js";
import type { Attributes } from "../xml/attribute/types.js";
import type { Warning } from "../types.js";
import { strokeOptionsFromAttributes, lookup } from "./attributes.js";
import type { StrokeOptions } from "./options.js";
import { outlineStroke } from "./stroke.js";
import type { StrokableTag, AttributeSource, StrokeOutline } from "./types.js";

/**
 * Outline the stroke of an SVG element: the filled equivalent of the
 * element's stroke, ready to be written as
 * `<path d="…" fill="<stroke color>" fill-rule="nonzero"/>`.
 *
 * @param tag Element name (`path`, `rect`, `circle`, `ellipse`, `line`,
 *   `polyline`, `polygon`).
 * @param attributes The element's attributes (see {@link
 *   strokeOptionsFromAttributes}).
 * @param overrides Options that take precedence over the attributes (e.g.
 *   `tolerance`).
 * @param warnings Optional collector for shape-conversion warnings.
 * @returns The outline, or `null` when the element has no stroke or no
 *   geometry.
 *
 * @example
 * ```ts
 * import { outlineElement } from "@gottheflag/etch/stroke";
 *
 * const outline = outlineElement("circle", {
 *   cx: "12", cy: "12", r: "9", stroke: "#000", "stroke-width": "2"
 * });
 * // outline.d → a ring: outer and inner contour, fill with nonzero
 * ```
 */
export function outlineElement(
	tag: StrokableTag,
	attributes: AttributeSource,
	overrides: StrokeOptions = {},
	warnings: Warning[] | null = null
): StrokeOutline | null {
	const options = strokeOptionsFromAttributes(attributes);

	if (!options) {
		return null;
	}

	const name = tag.toLowerCase() as StrokableTag;
	let d: string | null | undefined;

	if (name === "path") {
		d = lookup(attributes)("d");
	} else {
		const attrs: Attributes = Array.isArray(attributes)
			? attributes as Attributes
			: Object.entries(attributes)
				.filter((e): e is [ string, string ] => e[ 1 ] !== undefined)
				.map(([ n, value ]) => ({ name: n, value, offset: -1 }));

		d = convertShape(name, attrs, warnings);
	}

	if (!d) {
		return null;
	}

	return outlineStroke(d, { ...options, ...overrides });
}
