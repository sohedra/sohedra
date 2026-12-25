import type { Rspack } from "@rsbuild/core";

/**
 * Writes `\-` as `\x2d`, the same character: PrimJS refuses `\-` in a character class of a `u`
 * regular expression, and with it the whole script.
 *
 * @workaround unicode-class-dash kind=lynx-bug upstream=https://github.com/lynx-family/primjs/issues/530 delete-when="the newest Lynx release and its encoder read the escape"
 */
export default function escapeLoader(
	this: Rspack.LoaderContext,
	source: string,
	map?: string,
): void {
	// An even number of backslashes before it are escaped themselves.
	this.callback(null, source.replace(/(?<!\\)((?:\\\\)*)\\-/g, String.raw`$1\x2d`), map);
}
