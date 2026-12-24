/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Find the opening `<svg ...>` tag
 *
 * - `<svg>` < open tag
 * - `</svg>` < close tag
 *
 * @remarks
 * The SVG tag is not required to be the first tag in the SVG content.
 */
export const SVG_OPEN_RE = /<svg\b[^>]*>/i;
