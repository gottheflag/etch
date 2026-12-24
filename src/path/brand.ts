/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Branded } from "./types.js";

/**
 * Internal access to a {@link Path}'s cached representations.
 *
 * Lets the geometry and stroke modules accept a `Path` and reuse what it has
 * already computed, without importing the class (which would create an import
 * cycle) and without exposing the caches publicly.
 *
 * @internal
 */
export const PATH = Symbol.for("@gottheflag/etch/path");

/** Whether a value is an etch `Path`. @internal */
export function isPath(value: unknown): value is Branded {
	return typeof value === "object" && value !== null && PATH in value;
}
