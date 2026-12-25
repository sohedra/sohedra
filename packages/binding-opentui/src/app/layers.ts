// `mount` and `unmount` for layers above the app: a popup, a dialog, a toast. Svelte's own, with the
// app's renderer filled in, into an element of an app that `render` started.

import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { mount as svelteMount, unmount as svelteUnmount } from "svelte";
import type { Component } from "svelte";

import renderer from "../renderer/entry.ts";

type Bag = Record<string, unknown>;

/** What `mount` takes: where the layer goes, its props and its context. */
export interface MountOptions<Props extends Bag = Bag> {
	/**
	 * The element the layer goes in, after its children: `elementOf(renderer.root)` puts it above
	 * everything the app drew.
	 */
	target: OpenTUIElement;
	/** The component's props. */
	props?: Props;
	/**
	 * The contexts the component gets, as `getAllContexts()` returns them. A layer inherits none:
	 * read them while the component starts, and pass them on, the renderer's among them.
	 */
	// oxlint-disable-next-line typescript/no-explicit-any -- Svelte's own type of a context
	context?: Map<any, any>;
}

/**
 * Mounts a component into an element of a running app, a popup or a dialog above it, and returns
 * its exports, which `unmount` takes. A layer outlives the effect that mounted it: unmount it in
 * the effect's cleanup to tie it to the component.
 *
 * ```svelte
 * <script lang="ts">
 *   import { getAllContexts } from "svelte";
 *   import { elementOf, mount, unmount, useRenderer } from "@sohedra/svelte-opentui";
 *   import Layer from "./Layer.svelte";
 *
 *   const target = elementOf(useRenderer().root)!;
 *   const context = getAllContexts(); // while the component starts
 *   $effect(() => {
 *     const layer = mount(Layer, { target, context });
 *     return () => unmount(layer);
 *   });
 * </script>
 * ```
 */
export function mount<Props extends Bag, Exports extends Bag>(
	// oxlint-disable-next-line typescript/no-explicit-any -- Svelte's own: the component's bindings, whatever they are
	component: Component<Props, Exports, any>,
	options: MountOptions<NoInfer<Props>> & ({} extends Props ? {} : { props: NoInfer<Props> }),
): Exports {
	// Boundary: Svelte's `mount` takes its own node types; the app's renderer makes these.
	return svelteMount(component, { ...options, renderer } as never) as Exports;
}

/** Unmounts a component that `mount` returned. Its promise settles once its teardowns have run. */
export function unmount(component: Bag): Promise<void> {
	return svelteUnmount(component);
}
