import type { Compiled } from "./compile.ts";

/**
 * The JavaScript a loader hands its runtime: the code with its source map inline. Node.js shows
 * places in the file as written with it; Bun ignores the map of a plugin's file.
 */
export function withInlineMap({ code, map }: Pick<Compiled, "code" | "map">): string {
	const encoded = Buffer.from(JSON.stringify(map)).toString("base64");
	return `${code}\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,${encoded}\n`;
}
