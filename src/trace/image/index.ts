/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Raw pixel input for tracing, independent of any browser API: an
 * `ImageData`-like `{ width, height, data }` works as it is, and so do
 * grayscale or RGB buffers (`channels: 1 | 3`). Fields, thresholds, colour
 * quantization and distance transforms.
 */

export { pixel } from "./pixel.js";
export { inkField } from "./ink.js";
export { otsu, maskOf } from "./threshold.js";
export { distanceTransform } from "./distance.js";
export { quantize, hex } from "./quantize.js";
