// The build lowers the private fields of Svelte and of the modules it compiles to properties
// (private-fields-as-properties), not plain modules': the SWC of the oldest tools in the peer ranges
// lowers `#x in` wrong with that assumption. The build's lowering is checked in
// tests/build/plugin/lowering.test.ts.

import vm from "node:vm";

import { rspack } from "@rsbuild/core";
import { describe, expect, it } from "@rstest/core";

import manifest from "../../../../package.json" with { type: "json" };

describe("the reason plain modules' private fields stay in WeakMaps", () => {
	// Rspack 2.2.9 (rspeedy 0.18) and 2.3.2 and 2.3.3 (which Rsbuild 2.3.2 allows) lower `#x in` to a
	// call of the field's WeakMap even when the field is a property.
	it("is the Rspack that the oldest rspeedy and Rsbuild in the peer ranges bring", () => {
		expect(manifest.peerDependencies["@lynx-js/rspeedy"]).toMatch(/^\^0\.18\.6/);
		expect(manifest.peerDependencies["@rsbuild/core"]).toBe("^2.3.2");
	});

	// When the floors above bring an Rspack that passes this too, the assumption can take every
	// module, the refusal of `#x in` (private-brand-check-refused) can go, and so can the README's
	// line on plain classes.
	it("is gone from the installed Rspack, which lowers #x in right with the assumption", () => {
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
		expect(
			vm.runInThisContext(
				`(() => { ${code}\nreturn Branded.has(new Branded()) && !Branded.has({}); })()`,
			),
		).toBe(true);
	});
});
