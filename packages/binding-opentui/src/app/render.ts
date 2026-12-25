// `render`: an app on a terminal. Svelte's `mount`, with the OpenTUI renderer filled in, the
// renderer's root as the target, and the renderer's lifetime tied to the app's.

import { CliRenderer, createCliRenderer } from "@opentui/core";
import type { CliRendererConfig } from "@opentui/core";
import { mount, unmount } from "svelte";
import type { Component } from "svelte";

import renderer, { openTUIRenderer } from "../renderer/entry.ts";
import { withRenderer } from "./context.ts";

type Bag = Record<string, unknown>;

/** What `render` takes. */
export interface RenderOptions<Props extends Bag = Bag> {
	/** The component's props. */
	props?: Props;
	/**
	 * The renderer to draw with. A `CliRenderer` stays the caller's: unmounting leaves it running.
	 * Anything else is the config `createCliRenderer` takes (default `{}`), and the renderer it
	 * makes is the app's: unmounting destroys it.
	 */
	renderer?: CliRenderer | CliRendererConfig;
	/** The contexts the component gets, as `getAllContexts()` returns them. */
	// oxlint-disable-next-line typescript/no-explicit-any -- Svelte's own type of a context
	context?: Map<any, any>;
}

/** An app that `render` started. */
export interface RenderedApp {
	/** The renderer it draws with. */
	renderer: CliRenderer;
	/**
	 * Unmounts the app, and destroys the renderer if `render` made it. Its promise settles once the
	 * app's teardowns have run. Calling it again does nothing.
	 */
	unmount(): Promise<void>;
}

/**
 * Renders a component on the terminal and returns the running app.
 *
 * ```ts
 * import { render } from "@sohedra/svelte-opentui";
 * import App from "./App.svelte";
 *
 * const app = await render(App);
 * ```
 *
 * When the renderer is destroyed, by Ctrl+C or by its owner, the app is unmounted with it, so its
 * teardowns run and its timers stop.
 */
export async function render<Props extends Bag>(
	// oxlint-disable-next-line typescript/no-explicit-any -- Svelte's own: the component's bindings, whatever they are
	component: Component<Props, any, any>,
	...[options = {}]: {} extends Props
		? [options?: RenderOptions<NoInfer<Props>>]
		: [options: RenderOptions<NoInfer<Props>> & { props: NoInfer<Props> }]
): Promise<RenderedApp> {
	const given = options.renderer;
	const cli = given instanceof CliRenderer ? given : await createCliRenderer(given);
	let instance: ReturnType<typeof mount>;
	try {
		instance = mount(component, {
			target: openTUIRenderer.rootOf(cli.root),
			// Boundary: the signature asks for `props` whenever the component has a required one.
			props: options.props as Props,
			context: withRenderer(options.context, cli),
			renderer,
		});
	} catch (error) {
		if (cli !== given) cli.destroy();
		throw error;
	}
	let unmounted: Promise<void> | null = null;
	const unmountOnce = (): Promise<void> => {
		unmounted ??= unmount(instance);
		return unmounted;
	};
	const onDestroy = (): void => void unmountOnce();
	cli.once("destroy", onDestroy);
	return {
		renderer: cli,
		async unmount() {
			cli.off("destroy", onDestroy);
			await unmountOnce();
			if (cli !== given && !cli.isDestroyed) cli.destroy();
		},
	};
}
