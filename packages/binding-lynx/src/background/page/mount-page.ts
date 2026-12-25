import type { Component } from "svelte";

import type { SystemInfo } from "../../shared/lynx/lynx.ts";
import type { MountPageArguments, PageProps } from "../../shared/page/mount-page.ts";
import { Warnings } from "../elements/warnings.ts";
import type { BackgroundLynx } from "../lynx/lynx.ts";
import { startPage } from "./current-page.ts";
import type { BackgroundGlobals } from "./run.ts";

declare const lynx: BackgroundLynx;
declare const SystemInfo: SystemInfo;
declare const setTimeout: BackgroundGlobals["setTimeout"];

/** The bundler writes the build's mode in its place. */
declare const process: { readonly env: { readonly NODE_ENV?: string } };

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
	const OwnWarnings = process.env.NODE_ENV === "production" ? null : Warnings;
	startPage(lynx, { setTimeout }, component, props, OwnWarnings);
}
