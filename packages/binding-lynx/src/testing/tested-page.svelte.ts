import type { Component } from "svelte";

import type { PageProps } from "../shared/page/mount-page.ts";

/** What `TestedPage.svelte` shows: `rerender` changes the props. */
export class Tested {
	readonly component: Component<PageProps>;
	readonly context: ReadonlyMap<unknown, unknown>;
	props: PageProps = $state.raw({});

	constructor(
		component: Component<PageProps>,
		props: PageProps,
		context: ReadonlyMap<unknown, unknown>,
	) {
		this.component = component;
		this.props = props;
		this.context = context;
	}
}
