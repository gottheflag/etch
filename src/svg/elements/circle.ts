/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { num } from "../../math/basic.js";
import type { Attributes } from "../../xml/attribute/types.js";
import type { SVGNode } from "../tree/types.js";
import { PathElement } from "./path.js";
import { ShapeElement } from "./shape.js";

/**
 * Convert `<circle>` to path data using two 180° arcs.
 *
 * As required by the SVG spec, the path starts at the rightmost point
 * and runs in the positive angle direction (clockwise on screen), which
 * matters for dashing and for winding when combined with other paths.
 *
 * @param attrs `cx`, `cy`, `r`.
 *
 * @see {@link https://www.w3.org/TR/SVG/shapes.html#CircleElement | SVG spec
 * (circle)}
 */
export function circle(attrs: Attributes): string | null {
	/**
	 * Current x position
	 */
	const cx = num(attrs.find(attr => attr.name === "cx")?.value?.trim());
	/**
	 * Current y position
	 */
	const cy = num(attrs.find(attr => attr.name === "cy")?.value?.trim());
	/**
	 * Radius
	 */
	const r = num(attrs.find(attr => attr.name === "r")?.value?.trim());

	if (!(r > 0)) {
		return null;
	}

	return [
		// start at rightmost point
		`M${cx + r} ${cy}`,
		// big arc to leftmost point
		`A${r} ${r} 0 1 1 ${cx - r} ${cy}`,
		// second arc back to start
		`A${r} ${r} 0 1 1 ${cx + r} ${cy}`,
		`Z`
	].join("");
}

/**
 * Wrapper around a `<circle>` element.
 */
export class CircleElement extends ShapeElement {
	static tagName = "circle";

	/** Wrap `node` if it is a `<circle>` element. */
	static from(node: SVGNode): CircleElement | null {
		return this.is(node, "circle") ? new CircleElement(node) : null;
	}

	/**
	 * Convert to an equivalent `<path>`; presentation attributes are kept.
	 *
	 * @returns A new `Path`, or `null` when the shape renders nothing.
	 */
	toPathElement(): PathElement | null {
		const d = circle(this.node.attributes);

		return d
			? new PathElement(this.buildPathNode(d, [ "cx", "cy", "r" ]))
			: null;
	}
}
