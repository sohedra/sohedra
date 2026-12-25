import type { Component } from "svelte";

import type { SystemInfo } from "../shared/lynx/lynx.ts";
import type { PageProps } from "../shared/page/mount-page.ts";
import { cleanup, currentPage, startCurrentPage } from "./page.ts";

export interface RenderOptions<Props extends PageProps = PageProps> {
	readonly props?: Props;
	/** The contexts the component gets, as from a component around it. */
	readonly context?: ReadonlyMap<unknown, unknown>;
	/** What the native app gives every page. */
	readonly globalProps?: Record<string, unknown>;
	/** What the native app loads the page with. */
	readonly initData?: Record<string, unknown>;
	/** The phone, where it isn't an Android one: `{ platform: "iOS" }`. */
	readonly systemInfo?: Partial<SystemInfo>;
}

export interface Rendered<Props extends PageProps = PageProps> {
	/** Changes these props, and waits until the page shows it. */
	rerender(props: Partial<Props>): Promise<void>;
	/** Ends the page. Each test ends its own without it. */
	unmount(): void;
}

type RenderArguments<Props extends PageProps> = {} extends Props
	? [component: Component<Props>, options?: RenderOptions<Props>]
	: [component: Component<Props>, options: RenderOptions<Props> & { readonly props: Props }];

/** Shows `component` as the page, on both of Lynx's threads, and waits until it has settled. */
export async function render<Props extends PageProps>(
	...args: RenderArguments<Props>
): Promise<Rendered<Props>>;
export async function render(
	component: Component<PageProps>,
	options: RenderOptions = {},
): Promise<Rendered> {
	const {
		props = {},
		context = new Map(),
		globalProps = {},
		initData = {},
		systemInfo = {},
	} = options;
	const page = await startCurrentPage(component, {
		props,
		context,
		globalProps,
		initData,
		systemInfo,
	});
	return {
		async rerender(changes) {
			page.tested.props = { ...page.tested.props, ...changes };
			await page.settled();
		},
		unmount() {
			if (currentPage() === page) {
				cleanup();
			}
		},
	};
}
