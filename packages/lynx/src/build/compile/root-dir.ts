import path from "node:path";

/**
 * The folder Svelte counts a file's paths from: the app's, unless the app sets `rootDir`. Svelte's
 * default is the folder the build runs in, and it strips the folder's name as text: with no
 * separator after it, `app` would also strip the start of `app-ui/`.
 */
export function svelteRootDir(root: string, rootDir: string | undefined): string {
	return rootDir ?? root + path.sep;
}
