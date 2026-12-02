// The build lowers private fields to properties (private-fields-as-properties), with SWC's own
// assumption, which lowers `#x in` wrong. The build's lowering of private fields is checked in
// tests/build/plugin/lowering.test.ts.

import vm from "node:vm";

import { rspack } from "@rsbuild/core";
import { describe, expect, it } from "@rstest/core";

describe("the reason #x in throws with private fields as properties", () => {
	// A canary: SWC lowers `#x in` to a call of the field's WeakMap even when the field is a
	// property, so it calls `has` on the property's name. When SWC lowers it right, check
	// `Branded.has` in tests/fixtures/build/apps/lowering again, and drop the README's line on it.
	it("is that SWC lowers it to a WeakMap's has: the README's line on #x in stays", () => {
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
