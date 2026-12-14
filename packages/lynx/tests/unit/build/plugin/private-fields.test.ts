// The build lowers the private fields of Svelte and of the modules it compiles to properties
// (private-fields-as-properties), not plain modules': SWC's assumption lowers `#x in` wrong. The
// build's lowering is checked in tests/build/plugin/lowering.test.ts.

import { realpathSync } from "node:fs";
import { createRequire, findPackageJSON } from "node:module";
import vm from "node:vm";

import type * as Rsbuild from "@rsbuild/core";
import { describe, expect, it } from "@rstest/core";

// The Rsbuild rspeedy brings, which builds an app: older than this package's dev copy, whose SWC
// lowers `#x in` right.
const rspeedy = findPackageJSON("@lynx-js/rspeedy", import.meta.url);
// Boundary: `require` has no type.
const { rspack } = createRequire(realpathSync(rspeedy!))("@rsbuild/core") as typeof Rsbuild;

describe("the reason plain modules' private fields stay in WeakMaps", () => {
	// A canary: SWC lowers `#x in` to a call of the field's WeakMap even when the field is a
	// property. When the SWC of rspeedy and of the oldest Rsbuild in the peer range lowers it right,
	// the assumption can take every module, the refusal of `#x in` (private-brand-check-refused) can
	// go, and so can the README's line on plain classes.
	it("is that SWC lowers #x in to a WeakMap's has with the assumption", () => {
		const { code } = rspack.experiments.swc.transformSync(
			"class Branded { #brand = 1; static has(value) { return #brand in value; } }",
			{
				jsc: {
					parser: { syntax: "ecmascript" },
					target: "es2019",
					assumptions: { privateFieldsAsProperties: true },
				},
			},
		);
		const run = (): unknown =>
			vm.runInThisContext(
				`(() => { ${code}\nreturn Branded.has(new Branded()) && !Branded.has({}); })()`,
			);
		expect(run).toThrow(TypeError);
	});
});
