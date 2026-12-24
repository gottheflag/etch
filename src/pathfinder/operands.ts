/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../geometry/types.js";
import type { FillRule } from "../geometry/types.js";
import type { OperandInput, Operand } from "./types.js";

const isOperand = (x: OperandInput): x is Operand => typeof x === "object"
	&& x !== null
	&& !Array.isArray(x)
	&& "path" in x;

export const operandPath = (x: OperandInput): PathInput => (isOperand(x)
	? x.path
	: x);

export const operandRule = (x: OperandInput, fallback: FillRule): FillRule => (isOperand(x)
	? x.fillRule ?? fallback
	: fallback);
