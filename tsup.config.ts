import { defineConfig } from "tsup";

export default defineConfig({
	entry: {
		index: "src/index.ts",
		svg: "src/svg/index.ts",
		path: "src/path/index.ts",
		geometry: "src/geometry/index.ts",
		stroke: "src/stroke/index.ts",
		pathfinder: "src/pathfinder/index.ts",
		transform: "src/transform/index.ts",
		edit: "src/edit/index.ts",
		shape: "src/shape/index.ts",
		layout: "src/layout/index.ts",
		trace: "src/trace/index.ts",
		effect: "src/effect/index.ts",
		xml: "src/xml/index.ts",
		math: "src/math/index.ts",
		types: "src/types.ts",
	},
	format: [ "esm", "cjs" ],
	dts: true,
	sourcemap: true,
	clean: true,
	target: "es2022",
	splitting: false,
	treeshake: true,
	outDir: "dist"
});
