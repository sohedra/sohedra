import { CliRenderer, createCliRenderer, isRenderable } from "@opentui/core";
import type { CliRendererConfig, Renderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { flushSync, mount as svelteMount, tick, unmount as svelteUnmount } from "svelte";
import type { Component } from "svelte";

import type { ElementNode } from "../elements/element-node.ts";
import { destroyLeaving, elementFor, rootOf, targetNode } from "../elements/element-tree.ts";
import renderer from "../elements/renderer.ts";
import { inAppBoundary } from "../elements/svelte-internal.ts";
import { createPortalMarks } from "../elements/tree-node.ts";
import type { TreeNode } from "../elements/tree-node.ts";
import { sohedraError, warnOnce } from "../shared/index.ts";
import { rendererIn, withRenderer } from "./context.ts";
import type { Contexts } from "./context.ts";
import { endOnError, mountUntilEnd, throwUncaught } from "./lifetime.ts";
import type { Mounted, Running } from "./lifetime.ts";
import { recoverReleases } from "./lost-release.ts";
import { noteRenderer } from "./running-apps.ts";

/** What a component's props or exports are. Unlike with `unknown`, an `interface` is one too. */
// oxlint-disable-next-line typescript/no-explicit-any -- Svelte's own bound of a component's props
export type Bag = Record<string, any>;

// oxlint-disable-next-line typescript/no-explicit-any -- Svelte's own: the component's bindings, whatever they are
export type AnyComponent<Props extends Bag, Exports extends Bag> = Component<Props, Exports, any>;

/** `Options` with the component's props, which are required exactly when it needs some. */
export type WithProps<Options, Props extends Bag, Given = Props> = Options &
	({} extends Props
		? {
				/** The component's props. */
				props?: Given;
			}
		: {
				/** The component's props. */
				props: Given;
			});

/** The last argument of a function whose options can be left out when the component needs no props. */
export type OptionsFor<Options, Props extends Bag> = {} extends Props
	? [options?: Options]
	: [options: Options];

interface AppOptions {
	/**
	 * The renderer to draw with. A `CliRenderer` stays the caller's: unmounting leaves it running.
	 * Anything else is the config `createCliRenderer` takes (default `{}`), and the renderer it
	 * makes is the app's: unmounting destroys it.
	 */
	renderer?: CliRenderer | CliRendererConfig;
	/** The contexts the component gets, as `getAllContexts()` returns them. */
	context?: Contexts;
}

/**
 * What `render` takes. The props can be a function of the renderer, for what is made from it, as a
 * keymap is: `props: (renderer) => ({ keymap: createDefaultOpenTuiKeymap(renderer) })`.
 */
export type RenderOptions<Props extends Bag = Bag> = WithProps<
	AppOptions,
	Props,
	Props | ((renderer: CliRenderer) => Props)
>;

/** An app that `render` started. */
export interface RenderedApp<Exports extends Bag = Bag> {
	/** The renderer it draws with. */
	renderer: CliRenderer;
	/** What the component exports. */
	exports: Exports;
	/**
	 * Unmounts the app and the layers in it, and destroys the renderer if `render` made it. Its
	 * promise settles once the app's teardowns have run and the terminal is restored. It rejects when
	 * a teardown failed, and the terminal is restored then too. Calling it again does nothing more.
	 */
	unmount(): Promise<void>;
}

/**
 * Renders a component on the terminal and returns the running app, once its first effects have run.
 *
 * ```ts
 * import { render } from "@sohedra/svelte-opentui";
 * import App from "./App.svelte";
 *
 * const app = await render(App);
 * ```
 *
 * When the renderer is destroyed, by Ctrl+C or by its owner, the app is unmounted with it, so its
 * teardowns run and its timers stop. An error that no `<svelte:boundary>` of the app catches rejects
 * the promise while the app starts; later, it ends the app and is thrown as an uncaught error.
 */
export async function render<Props extends Bag, Exports extends Bag>(
	component: AnyComponent<Props, Exports>,
	...[options]: OptionsFor<RenderOptions<NoInfer<Props>>, NoInfer<Props>>
): Promise<RenderedApp<Exports>> {
	assertComponent(component);
	const given = options?.renderer;
	const isOwn = !(given instanceof CliRenderer);
	if (isOwn && given !== undefined && !isPlainObject(given)) {
		throw sohedraError("not_a_renderer", {});
	}
	const cli = isOwn ? await createCliRenderer(given) : given;
	noteRenderer(cli);

	let app: Running<Exports> | null = null;
	const stopUpdating = updateBeforeInput(cli);
	const stopRecovering = recoverReleases(cli);
	const unmount = async (): Promise<void> => {
		stopUpdating();
		stopRecovering();
		try {
			await app?.end();
		} finally {
			if (isOwn) {
				cli.destroy();
				// What is written before the terminal is restored is lost. OpenTUI reports when that fails.
				await cli.closed.catch(() => {});
			}
		}
	};
	let startErrors: unknown[] | null = [];
	const endApp = endOnError(unmount);
	const onError = (error: unknown): void => {
		if (startErrors === null) {
			endApp(error);
		} else {
			startErrors.push(error);
		}
	};

	const target = rootOf(cli.root);
	try {
		const props = typeof options?.props === "function" ? options.props(cli) : options?.props;
		app = mountUntilEnd({ renderer: cli, target, isLayer: false }, () =>
			mountGuarded(component, {
				target,
				props,
				context: withRenderer(options?.context, cli),
				onError,
			}),
		);
		await tick();
		if (startErrors.length > 0) throw startErrors.shift();
	} catch (error) {
		await unmount().catch((cleanupError: unknown) => startErrors?.push(cleanupError));
		throwUncaught(...startErrors);
		throw error;
	}
	startErrors = null;
	// OpenTUI told of its end before the app was mounted, or before `render` was called.
	if (cli.isDestroyed) {
		await unmount();
	}
	return { renderer: cli, exports: app.exports, unmount };
}

/**
 * Shows what one key or paste changed before the next is handled. The terminal sends several at once,
 * and an input that Enter emptied would otherwise keep its text: Svelte saw it empty before and after.
 */
function updateBeforeInput(renderer: CliRenderer): () => void {
	const update = (): boolean => {
		try {
			flushSync();
		} catch (error) {
			// OpenTUI would take it for a fault of its parser, and drop the keys that follow.
			throwUncaught(error);
		}
		// An element that is gone would have the focus still.
		destroyLeaving();
		return false;
	};
	renderer.prependInputHandler(update);
	renderer.keyInput.prependListener("paste", update);
	return () => {
		renderer.removeInputHandler(update);
		renderer.keyInput.off("paste", update);
	};
}

interface LayerOptions {
	/**
	 * What the layer goes in, after what is there: an element of the app, or any renderable.
	 * `renderer.root` puts it above everything the app drew.
	 */
	target: OpenTUIElement | Renderable;
	/**
	 * The contexts the component gets, as `getAllContexts()` returns them. A layer inherits none but
	 * the renderer, which is the target's: read them while a component starts, and pass them on.
	 */
	context?: Contexts;
}

/** What `mount` takes: where the layer goes, its props and its context. */
export type MountOptions<Props extends Bag = Bag> = WithProps<LayerOptions, Props>;

/** The end of each layer, by the exports `mount` returned. */
const layers = new WeakMap<Bag, () => Promise<void>>();

/**
 * Mounts a component into an element of a running app and returns its exports, which `unmount`
 * takes. In a component, use `<Portal>` for a popup or a dialog: it keeps the contexts and goes with
 * the component. `mount` is for code outside components, such as a command that opens a dialog.
 *
 * ```ts
 * const app = await render(App);
 * const dialog = mount(Dialog, { target: app.renderer.root });
 * // later
 * await unmount(dialog);
 * ```
 *
 * The layer runs until `unmount`, also when an effect mounted it. Without that, it ends with the app
 * its target is in, and when its renderer is destroyed; one in the root ends with the last app there.
 */
export function mount<Props extends Bag, Exports extends Bag>(
	component: AnyComponent<Props, Exports>,
	options: MountOptions<NoInfer<Props>>,
): Exports {
	assertComponent(component);
	const known = rendererIn(options.context);
	if (known === undefined && isRenderable(options.target) && !showsApp(options.target)) {
		throw sohedraError("mount_before_app", {});
	}
	const target = targetNode(options.target);
	if (target === null) throw sohedraError("mount_target", {});
	const cli = known ?? rendererOf(target);
	const object = target.renderable;
	const isGone = isRenderable(object) && object.isDestroyed;
	// An object that went with its renderer is no error: the layer ends at once.
	if (cli === undefined || (isGone && !cli.isDestroyed)) throw sohedraError("mount_off_screen", {});

	const layer: Running<Exports> = mountUntilEnd({ renderer: cli, target, isLayer: true }, () =>
		mountGuarded(component, {
			target,
			props: options.props,
			context: withRenderer(options.context, cli),
			onError: endOnError(() => layer.end()),
		}),
	);
	layers.set(layer.exports, layer.end);
	if (cli.isDestroyed) {
		layer.end().catch(throwUncaught);
	}
	return layer.exports;
}

/**
 * Unmounts a component by the exports `mount` returned. Its promise settles once its teardowns have
 * run. An app ends with the `unmount` that `render` returned.
 */
export async function unmount(component: Bag): Promise<void> {
	const end = layers.get(component);
	if (end === undefined) {
		warnOnce("not_mounted", {});
		return;
	}
	await end();
}

/** Whether the renderer of `object` shows an app, or did when it was destroyed. */
function showsApp(object: Renderable): boolean {
	// Boundary: a scrollback surface's objects have no root here, and show no app.
	const { root } = object.ctx as Partial<CliRenderer>;
	return root !== undefined && (root.isDestroyed || elementFor(root) !== null);
}

/** The renderer that shows `target`; undefined while none does. */
function rendererOf(target: ElementNode): CliRenderer | undefined {
	for (let node: TreeNode | null = target; node !== null; node = node.parent) {
		if (node.renderable !== null && isRenderable(node.renderable)) {
			// Boundary: a scrollback surface's objects have the part of a renderer that drawing needs.
			return node.renderable.ctx as CliRenderer;
		}
	}
	return undefined;
}

/**
 * Svelte's `mount`, in a boundary: without one, an error in an effect of this component stops the
 * effects of every other app of the process. While it mounts, an error is thrown to the caller.
 */
export function mountGuarded<Props extends Bag, Exports extends Bag>(
	component: AnyComponent<Props, Exports>,
	options: {
		target: ElementNode;
		props: Props | undefined;
		context: Contexts | undefined;
		onError(error: unknown): void;
	},
): Mounted<Exports> {
	let isMounted = false;
	let exports: Exports | undefined;
	const root = (anchor: object, props: Props): Bag => {
		inAppBoundary(
			anchor,
			() => (isMounted ? options.onError : undefined),
			(inside) => {
				// Boundary: this is how Svelte calls a component; its types know only `mount`.
				const start = component as unknown as (anchor: object, props: Props) => Exports;
				exports = start(inside, props);
			},
		);
		return {};
	};
	// The target may be an element that an app's component empties.
	const { start, end } = createPortalMarks();
	renderer.insert(options.target, start, null);
	renderer.insert(options.target, end, null);
	const removeMarks = (): void => {
		renderer.remove(start);
		renderer.remove(end);
	};
	let instance: Bag;
	try {
		// Boundary: Svelte's `mount` is typed for the DOM; with `renderer`, the target is its node.
		instance = svelteMount(
			root as never,
			{
				target: options.target,
				anchor: end,
				props: options.props ?? {},
				context: options.context,
				renderer,
			} as never,
		) as Bag;
	} catch (error) {
		removeMarks();
		throw error;
	}
	isMounted = true;
	return {
		// Boundary: a component without exports returns nothing, which `Exports` calls `{}`.
		exports: exports ?? ({} as Exports),
		unmount() {
			const unmounted = svelteUnmount(instance);
			removeMarks();
			return unmounted;
		},
	};
}

/** A file that nothing compiled gives its path, and a wrong import gives undefined. */
export function assertComponent(component: unknown): void {
	if (typeof component !== "function") {
		throw sohedraError("not_a_component", { got: typeof component });
	}
}

function isPlainObject(value: object): boolean {
	const prototype: unknown = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}
