// Runs components on Node.js: `node --import @sohedra/svelte-opentui/node app.ts`, with
// `--experimental-ffi` before Node.js 26.13. Every import resolves with Svelte's
// `svelte-custom-renderer` condition (its client runtime), and with `development` unless
// NODE_ENV is "production" (its messages in full); Svelte files load compiled.

import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";

import { compileComponent, compileRuneModule } from "./compile.ts";
import { withInlineMap } from "./source-text.ts";

const DEVELOPMENT = process.env["NODE_ENV"] !== "production";
const CONDITIONS = DEVELOPMENT
	? ["svelte-custom-renderer", "development"]
	: ["svelte-custom-renderer"];

/** A file the compile step loads, with its rune module's extension, if it is one. */
const COMPILED = /\.svelte(\.js|\.ts)?$/;

registerHooks({
	resolve(specifier, context, nextResolve) {
		const missing = CONDITIONS.filter((condition) => !context.conditions.includes(condition));
		if (missing.length === 0) return nextResolve(specifier, context);
		return nextResolve(specifier, { ...context, conditions: [...missing, ...context.conditions] });
	},
	load(url, context, nextLoad) {
		const match = url.startsWith("file:") ? COMPILED.exec(new URL(url).pathname) : null;
		if (!match) return nextLoad(url, context);
		const filename = fileURLToPath(url);
		const source = readFileSync(filename, "utf8");
		const options = { filename, development: DEVELOPMENT };
		const compiled =
			match[1] === undefined
				? compileComponent(source, options)
				: compileRuneModule(match[1] === ".ts" ? stripTypeScriptTypes(source) : source, options);
		return { format: "module", source: withInlineMap(compiled), shortCircuit: true };
	},
});
