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
 * Convert `<line>` to an `M ... L ...` path.
 *
 * @param attrs `x1`, `y1`, `x2`, `y2`.
 *
 * @see {@link https://www.w3.org/TR/SVG/shapes.html#LineElement | SVG spec
 * (line)}
 */
export function line(attrs: Attributes): string | null {
	const x1 = num(attrs.find(attr => attr.name === "x1")?.value?.trim());
	const y1 = num(attrs.find(attr => attr.name === "y1")?.value?.trim());
	const x2 = num(attrs.find(attr => attr.name === "x2")?.value?.trim());
	const y2 = num(attrs.find(attr => attr.name === "y2")?.value?.trim());

	return `M${x1} ${y1}L${x2} ${y2}`;
}

/**
 * Wrapper around a `<line>` element.
 */
export class LineElement extends ShapeElement {
	static tagName = "line";

	/** Wrap `node` if it is a `<line>` element. */
	static from(node: SVGNode): LineElement | null {
		return this.is(node, "line") ? new LineElement(node) : null;
	}

	/**
	 * Convert to an equivalent `<path>`; presentation attributes are kept.
	 *
	 * @returns A new `Path`, or `null` when the shape renders nothing.
	 */
	toPathElement(): PathElement | null {
		const d = line(this.node.attributes);

		return d
			? new PathElement(this.buildPathNode(d, [ "x1", "y1", "x2", "y2" ]))
			: null;
	}
}
