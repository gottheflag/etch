/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { SVGNode } from "../tree/types.js";
import { ShapeElement } from "./shape.js";

/**
 * Wrapper around a `<path>` element.
 */
export class PathElement extends ShapeElement {
	static tagName = "path";

	/** Wrap `node` if it is a `<path>` element. */
	static from(node: SVGNode): PathElement | null {
		return this.is(node, "path") ? new PathElement(node) : null;
	}

	/** The raw `d` attribute (empty string when missing). */
	get d(): string {
		return this.getAttribute("d") ?? "";
	}

	/** A path is already a path; returns itself. */
	toPathElement(): PathElement {
		return this;
	}
}
