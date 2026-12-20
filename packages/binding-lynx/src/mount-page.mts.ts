import type { Component } from "svelte";

import type { SystemInfo } from "./common/lynx/system-info.ts";
import type { MountPageArguments, PageProps } from "./mount-page.ts";
import type { MainThreadGlobals } from "./page/page.mts.ts";
import { startMainThread } from "./page/page.mts.ts";

export const systemInfo: SystemInfo = lynx.SystemInfo;

/** The main thread's half: draws the first frame of `component`, then what the background sends. */
export function mountPage<Props extends PageProps>(...args: MountPageArguments<Props>): void;
export function mountPage(
	component: Component<PageProps>,
	{ props = {} }: { readonly props?: PageProps } = {},
): void {
	// Boundary: the main thread's global object has Lynx's element functions.
	startMainThread(lynx, globalThis as unknown as MainThreadGlobals, component, props);
}
