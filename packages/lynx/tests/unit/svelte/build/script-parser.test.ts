// The build reads a plain module as an ES module, or as a script when only a script parses, as
// CommonJS in a dependency may be written. A module that parses neither way reports the module's
// error.

import { describe, expect, it } from "@rstest/core";

import { scriptParser } from "../../../../src/svelte/build/index.ts";

const parse = scriptParser();

describe("scriptParser", () => {
	it("reads a script that only a script's rules allow", () => {
		expect(parse("with (module) exports.mode = 0644;\n", false)).toMatchObject({
			type: "Program",
			sourceType: "script",
		});
	});

	it("reports the module's error when the script fails too", () => {
		expect(() => parse('with (a) {}\nimport b from "b";\n', false)).toThrow(
			"'with' in strict mode (1:0)",
		);
	});
});
