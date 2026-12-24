/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import type { SVGNode } from "../../svg/tree/types.js";
import type { ShapeElement } from "../../svg/elements/shape.js";
import type { Warning } from "../../types.js";
import { strokeOptionsFromAttributes } from "../attributes.js";
import type { StrokeOptions } from "../options.js";
import { outlineElement } from "../outline-element.js";
import { outlineStroke } from "../stroke.js";
import type { StrokableTag, AttributeSource } from "../types.js";

const STROKABLE: ReadonlySet<string> = new Set([
	"path",
	"rect",
	"circle",
	"ellipse",
	"line",
	"polyline",
	"polygon"
]);

/**
 * The filled outline of a stroke.
 *
 * @param path The stroked path.
 * @param options Width, joins, caps, dashes, accuracy; `clean: true` merges
 * overlapping parts into Illustrator-clean contours.
 * @returns A path to fill with `fill-rule="nonzero"`.
 */
export function outline(path: PathInput, options: StrokeOptions = {}): Path {
	return Path.fromSegments(outlineStroke(path, options).segments);
}

/**
 * The filled outline of an SVG element's stroke, read from its `stroke-*`
 * attributes (and inline `style`).
 *
 * @param element A tree node (`<path>`, `<rect>`, `<circle>`, ...), such as
 * a result of `svg.find()`, or an element wrapper such as `RectElement`.
 * @param overrides Options that take precedence over the attributes.
 * @param warnings Optional collector for shape-conversion warnings.
 * @returns The outline, or `null` when the node is not a strokable element,
 * has no stroke, or has no geometry.
 */
export function fromElement(
	element: SVGNode | ShapeElement,
	overrides: StrokeOptions = {},
	warnings: Warning[] | null = null
): Path | null {
	const node = "node" in element ? element.node : element;

	if (node.type !== "element" || !STROKABLE.has(node.name.toLowerCase())) {
		return null;
	}

	const result = outlineElement(
		node.name as StrokableTag,
		node.attributes,
		overrides,
		warnings
	);

	return result ? Path.fromSegments(result.segments) : null;
}

/**
 * Stroke options from presentation attributes (`stroke-width`,
 * `stroke-linejoin`, `stroke-linecap`, `stroke-miterlimit`,
 * `stroke-dasharray`, `stroke-dashoffset`, and inline `style`).
 *
 * @returns The options, or `null` when the element has no visible stroke.
 */
export function options(attributes: AttributeSource): StrokeOptions | null {
	return strokeOptionsFromAttributes(attributes);
}
