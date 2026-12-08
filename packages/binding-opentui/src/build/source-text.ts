// The JavaScript a loader hands its runtime for a compiled file: the code with its source map
// inline, so that stack traces point at the file as written.

import type { Compiled } from "./compile.ts";

/** `code` with `map` appended as a data URL, the form both runtimes read. */
export function withInlineMap({ code, map }: Compiled): string {
	const encoded = Buffer.from(JSON.stringify(map)).toString("base64");
	return `${code}\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,${encoded}\n`;
}
