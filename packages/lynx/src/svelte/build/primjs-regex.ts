// Rewrites Svelte's tag-name regex (`REGEX_VALID_TAG_NAME`, `src/utils.js`), which the main
// thread's first frame runs for `<svelte:element>`: its class has a `\-`, written here as
// `\u002D`, which means the same.
//
// Lynx's engine (PrimJS) refuses `\-` in a character class of a `/u` regex, on both threads: Lynx's
// encoder fails the main thread's build, and the background script fails to load. SWC does not
// lower `/u` regexes at any target, so this is a rewrite of the source text.
//
// @workaround primjs-class-dash-escape kind=lynx-bug upstream=https://github.com/lynx-family/primjs/issues/530 delete-when="PrimJS accepts \- in a /u character class"

/** One regex to rewrite. */
interface PrimjsRegexRewrite {
	/** The file in Svelte's `src` folder, with `/` separators. */
	file: string;
	/** The declaration, from the name to the end of the regex: the name, then the regex. */
	declaration: RegExp;
	/** The regex's name. */
	name: string;
}

/** The regexes the build rewrites. */
export const PRIMJS_REGEX_REWRITES: readonly PrimjsRegexRewrite[] = [
	{
		file: "utils.js",
		declaration: /(REGEX_VALID_TAG_NAME\s*=\s*)(\/\^\[a-zA-Z\][\s\S]*?\/u;)/,
		name: "REGEX_VALID_TAG_NAME",
	},
];

/** A `\-` that is not the second half of an escaped backslash (`\\-`). */
const DASH_ESCAPE = /(?<!\\)((?:\\\\)*)\\-/g;

/** Whether `resourcePath` is `file` of Svelte's `src` folder. */
export const isPrimjsRegexFile = (resourcePath: string, file: string): boolean =>
	resourcePath.replace(/\\/g, "/").endsWith(`/svelte/src/${file}`);

/**
 * The file's source with its regex's `\-` written as `\u002D`; `undefined` when `resourcePath` is
 * none of the files; the regex's name when the file is one of them and the declaration is not there.
 */
export function rewritePrimjsRegex(
	source: string,
	resourcePath: string,
): string | { missing: string } | undefined {
	const rewrite = PRIMJS_REGEX_REWRITES.find((entry) =>
		isPrimjsRegexFile(resourcePath, entry.file),
	);
	if (rewrite === undefined) return undefined;
	if (!rewrite.declaration.test(source)) return { missing: rewrite.name };
	// Outside a class, a `/u` regex may not hold `\-` at all, so each one is in a class.
	return source.replace(
		rewrite.declaration,
		(_, prefix: string, regex: string) => `${prefix}${regex.replace(DASH_ESCAPE, "$1\\u002D")}`,
	);
}
