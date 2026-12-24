/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Attributes } from "../../xml/attribute/types.js";
import type { SVGNode } from "../tree/types.js";
import { PathElement } from "./path.js";
import { ShapeElement } from "./shape.js";

/**
 * Convert `<polygon>`/`<polyline>` points to a path.
 *
 * @param attrs `points`.
 *
 * @see {@link https://www.w3.org/TR/SVG/shapes.html#PolygonElement | SVG spec
 * (polygon)}
 * @see {@link https://www.w3.org/TR/SVG/shapes.html#PolylineElement | SVG spec
 * (polyline)}
 */
export function polyline(attrs: Attributes): string | null {
	const pts = attrs.find(attr => attr.name === "points")?.value?.trim() || "";

	if (!pts) {
		return null;
	}

	const nums = pts.split(/[\s,]+/)
		.map(Number)
		.filter(n => Number.isFinite(n));

	// An odd trailing coordinate is ignored (SVG error handling renders up to
	// the error).
	if (nums.length % 2 !== 0) {
		nums.pop();
	}

	// Need at least 2 points.
	if (nums.length < 4) {
		return null;
	}

	let d = `M${nums[ 0 ]} ${nums[ 1 ]}`;

	for (let i = 2; i < nums.length; i += 2) {
		d += `L${nums[ i ]} ${nums[ i + 1 ]}`;
		// i and i+1 are x,y of each subsequent point
	}

	return d;
}

/**
 * Wrapper around a `<polyline>` element.
 */
export class PolylineElement extends ShapeElement {
	static tagName = "polyline";

	/** Wrap `node` if it is a `<polyline>` element. */
	static from(node: SVGNode): PolylineElement | null {
		return this.is(node, "polyline") ? new PolylineElement(node) : null;
	}

	/**
	 * Convert to an equivalent `<path>`; presentation attributes are kept.
	 *
	 * @returns A new `Path`, or `null` when the shape renders nothing.
	 */
	toPathElement(): PathElement | null {
		const d = polyline(this.node.attributes);

		return d ? new PathElement(this.buildPathNode(d, [ "points" ])) : null;
	}
}
