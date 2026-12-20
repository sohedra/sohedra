import type { Component } from "svelte";

import type { SystemInfo } from "./common/lynx/system-info.ts";
import type { MountPageArguments, PageProps } from "./mount-page.ts";
import { startPage } from "./page/page.bts.ts";

/** The device and Lynx's version. It never changes. */
export const systemInfo: SystemInfo = SystemInfo;

/**
 * Shows `component` as the view's page. Call it once, from the app's entry: the main thread draws
 * its first frame, then the background runs it.
 */
export function mountPage<Props extends PageProps>(...args: MountPageArguments<Props>): void;
export function mountPage(
	component: Component<PageProps>,
	{ props = {} }: { readonly props?: PageProps } = {},
): void {
	startPage(lynx, { setTimeout }, component, props);
}
