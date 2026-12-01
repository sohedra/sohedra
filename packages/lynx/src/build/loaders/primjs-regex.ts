// Rewrites the regex of Svelte's own text that Lynx's engine refuses (see `rewritePrimjsRegex`).
// The rule that runs this matches that file only.

import type { Rspack } from "@rsbuild/core";

import { rewritePrimjsRegex } from "../../svelte/build/index.ts";
import { buildWarning } from "../diagnostics/messages.ts";

export default function primjsRegexLoader(this: Rspack.LoaderContext, source: string): string {
	this.cacheable(true);
	const result = rewritePrimjsRegex(source, this.resourcePath);
	if (result === undefined) return source;
	if (typeof result === "string") return result;
	// Svelte's file is not what the build expected: if it still has the `\-`, the build's regex check
	// stops the build at it; if not, the engine runs it.
	const { message } = buildWarning({
		code: "primjs_regex_moved",
		details: { file: this.resourcePath, name: result.missing },
	});
	this.emitWarning(Object.assign(new Error(message), { stack: "" }));
	return source;
}
