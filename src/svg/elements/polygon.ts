/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Attributes } from "../../xml/attribute/types.js";
import type { SVGNode } from "../tree/types.js";
import { PathElement } from "./path.js";
import { polyline } from "./polyline.js";
import { ShapeElement } from "./shape.js";

/**
 * Convert `<polygon>` points to closed path data.
 *
 * @param attrs `points`.
 * @see {@link https://www.w3.org/TR/SVG/shapes.html#PolygonElement | SVG spec
 * (polygon)}
 */
export function polygon(attrs: Attributes): string | null {
	const d = polyline(attrs);

	if (!d) {
		return null;
	}

	return `${d}Z`;
}

/**
 * Wrapper around a `<polygon>` element.
 */
export class PolygonElement extends ShapeElement {
	static tagName = "polygon";

	/** Wrap `node` if it is a `<polygon>` element. */
	static from(node: SVGNode): PolygonElement | null {
		return this.is(node, "polygon") ? new PolygonElement(node) : null;
	}

	/**
	 * Convert to an equivalent `<path>`; presentation attributes are kept.
	 *
	 * @returns A new `Path`, or `null` when the shape renders nothing.
	 */
	toPathElement(): PathElement | null {
		const d = polygon(this.node.attributes);

		return d ? new PathElement(this.buildPathNode(d, [ "points" ])) : null;
	}
}
