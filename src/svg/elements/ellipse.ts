/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Attributes } from "../../xml/attribute/types.js";
import { num } from "../../math/basic.js";
import { ShapeElement } from "./shape.js";
import type { SVGNode } from "../tree/types.js";
import { PathElement } from "./path.js";

/**
 * Convert `<ellipse>` to path data using two 180° arcs, starting at the
 * rightmost point in the positive angle direction (SVG spec order).
 *
 * @param attrs `cx`, `cy`, `rx`, `ry`.
 *
 * @see {@link https://www.w3.org/TR/SVG/shapes.html#EllipseElement | SVG spec
 * (ellipse)}
 */
export function ellipse(attrs: Attributes): string | null {
	/**
	 * Current x/y position
	 */
	const cx = num(attrs.find(attr => attr.name === "cx")?.value?.trim());
	const cy = num(attrs.find(attr => attr.name === "cy")?.value?.trim());
	/**
	 * Horizontal/vertical radius
	 */
	const rx = num(attrs.find(attr => attr.name === "rx")?.value?.trim());
	const ry = num(attrs.find(attr => attr.name === "ry")?.value?.trim());

	/**
	 * Both radii must be positive
	 */
	if (!(rx > 0 && ry > 0)) {
		return null;
	}

	return [
		// start at rightmost point
		`M${cx + rx} ${cy}`,
		// arc to leftmost point
		`A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}`,
		// arc back to start
		`A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}`,
		`Z`
	].join("");
}

/**
 * Wrapper around a `<ellipse>` element.
 */
export class EllipseElement extends ShapeElement {
	static tagName = "ellipse";

	/** Wrap `node` if it is a `<ellipse>` element. */
	static from(node: SVGNode): EllipseElement | null {
		return this.is(node, "ellipse") ? new EllipseElement(node) : null;
	}

	/**
	 * Convert to an equivalent `<path>`; presentation attributes are kept.
	 *
	 * @returns A new `Path`, or `null` when the shape renders nothing.
	 */
	toPathElement(): PathElement | null {
		const d = ellipse(this.node.attributes);

		return d
			? new PathElement(this.buildPathNode(d, [ "cx", "cy", "rx", "ry" ]))
			: null;
	}
}
