import type { Component } from "svelte";

import type { SystemInfo } from "../../shared/lynx/lynx.ts";
import type { MountPageArguments, PageProps } from "../../shared/page/mount-page.ts";
import type { MainThreadLynx } from "../lynx/lynx.ts";
import { startMainThread } from "./current-page.ts";
import type { MainThreadGlobals } from "./page.ts";

declare const lynx: MainThreadLynx;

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
