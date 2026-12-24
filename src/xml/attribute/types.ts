/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * A single parsed tag attribute.
 */
export interface Attribute {
	/** Attribute name as written (e.g. `"stroke-width"`, `"xlink:href"`). */
	name: string;
	/** Attribute value (entity-decoded when produced by the tree parser). */
	value: string;
	/** Original value before entity decoding, when it differed. */
	raw?: string;
	/**
	 * Offset of the attribute name in the parsed source (`-1` for synthesized
	 * attributes).
	 */
	offset: number;
	/**
	 * Quote character used in the source, or `null` for unquoted/boolean
	 * attributes.
	 */
	quote?: '"' | "'" | null;
}

/**
 * Ordered list of tag attributes (order and duplicates are preserved).
 */
export type Attributes = Attribute[];
