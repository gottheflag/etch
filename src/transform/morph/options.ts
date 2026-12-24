/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Options for {@link morph}. */
export interface MorphOptions {
	/**
	 * Fill rule used to tell outer boundaries from holes. Default `"nonzero"`.
	 */
	fillRule?: "nonzero" | "evenodd";
}
