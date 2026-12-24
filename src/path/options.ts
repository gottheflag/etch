/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Options for {@link Path.toString}. */
export interface PathStringOptions {
	/**
	 * Decimal places for every written number. Omit to write numbers as they
	 * are.
	 */
	precision?: number;
}

/** Options for {@link serializePath}. */
export interface SerializePathOptions {
	/**
	 * Decimal places for every written number. Omit to write numbers as they
	 * are.
	 */
	precision?: number;
}
