/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Options for {@link parseTree}.
 */
export interface TreeOptions {
	preserveWhitespace?: boolean;
	decodeEntities?: boolean;
	comment?: {
		keepEmpty?: boolean;
	};
}

/**
 * Options for tree serialization.
 */
export interface SerializeTreeOptions {
	pretty?: boolean;
	indent?: string;
	newline?: string;
	selfClose?: boolean;
	preserveRawEntities?: boolean;
}
