import { spawnSync } from "node:child_process";
import path from "node:path";

import { expect, it } from "@rstest/core";

/** Encodes its argument as a main thread's script, with the encoder Lynx's template plugin uses. */
const program = `
	const { createRequire } = require("node:module");
	const plugin = require.resolve("@lynx-js/template-webpack-plugin/package.json");
	const { encode } = createRequire(plugin)("@lynx-js/tasm");
	encode({
		compilerOptions: { enableFiberArch: true, useLepusNG: true, targetSdkVersion: "3.2" },
		sourceContent: { dsl: "react_nodiff", appType: "card", config: { lepusStrict: true } },
		lepusCode: { root: process.argv[1], lepusChunk: {} },
		manifest: { "/app-service.js": "" },
		css: { cssMap: {}, cssSource: {}, contentMap: new Map() },
		customSections: {},
	});
`;

function encode(script: string): { readonly status: number | null; readonly stderr: string } {
	return spawnSync(process.execPath, ["-e", program, script], {
		cwd: path.resolve(import.meta.dirname, "../.."),
		encoding: "utf8",
	});
}

// When this fails, the encoder reads `\-`: once the newest Lynx does too, delete the escape loader.
it("still needs `\\-` rewritten for Lynx's encoder", () => {
	expect(encode(String.raw`/[a.\x2d]/u`).status).toBe(0);
	expect(encode(String.raw`/[a.\-]/u`).stderr).toContain("invalid escape sequence");
});
