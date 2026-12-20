import type { Component } from "svelte";

// Boundary: Svelte constrains a component's props to `Record<string, any>`.
// oxlint-disable-next-line typescript/no-explicit-any -- an interface isn't a `Record<string, unknown>`
export type PageProps = Record<string, any>;

/** The app's root component and, when it has required props, their values. */
export type MountPageArguments<Props extends PageProps> =
	Partial<Props> extends Props
		? [component: Component<Props>, options?: { readonly props?: Props }]
		: [component: Component<Props>, options: { readonly props: Props }];
