/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Extract attributes from an XML/SVG/HTML tag.
 *
 * Supports:
 * - Double-quoted values: `key="value"`.
 * - Single-quoted values: `key='value'`.
 * - Unquoted values: `key=value`.
 * - Boolean attributes: `disabled`
 *
 * ```
 * group[ 1 ] = attribute name
 * group[ 2 ] = double-quoted value
 * group[ 3 ] = single-quoted value
 * group[ 4 ] = unquoted value
 * ```
 *
 * @example
 * ```ts
 * const match = ATTRIBUTE_RE.exec(`width="100"`);
 *
 * match?.[ 1 ]; // "width"
 * match?.[ 2 ]; // "100"
 * ```
 */
export const ATTRIBUTE_RE = /([^\s=\/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
