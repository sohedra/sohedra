import { types } from "node:util";

import type { KeyEvent, Renderable } from "@opentui/core";
import { KEYMAP_EXTENSION_CONTEXT } from "@opentui/keymap";
import type {
	ActiveKey,
	ActiveKeyOptions,
	Keymap,
	KeySequencePart,
	Layer,
	ReactiveMatcher,
} from "@opentui/keymap";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { getContext, onDestroy, onMount, setContext, untrack } from "svelte";
import { fromAction } from "svelte/attachments";
import { createSubscriber } from "svelte/reactivity";
import { toStore } from "svelte/store";

import { sohedraError } from "../shared/index.ts";

/** The keymap of an OpenTUI renderer, as `createDefaultOpenTuiKeymap(renderer)` makes it. */
export type OpenTUIKeymap = Keymap<Renderable, KeyEvent>;

type RegisteredLayer = Layer<Renderable, KeyEvent>;

/** A layer of a keymap: commands, the keys bound to them, and the fields of the keymap's addons. */
export interface KeymapLayer extends Pick<
	RegisteredLayer,
	"bindings" | "commands" | "priority" | "targetMode"
> {
	/** A field an addon reads, such as `enabled`. */
	[field: string]: unknown;
}

/** The layer `useBindings` takes. */
export interface BindingsLayer extends KeymapLayer {
	/**
	 * The element whose focus turns the layer on, from `bind:this`; without it, the layer is always
	 * on. While it is null, undefined or off the screen, the layer waits. By `targetMode`, the focus
	 * is on the element or inside it (`"focus-within"`, the default) or on the element itself
	 * (`"focus"`).
	 */
	target?: OpenTUIElement | Renderable | null | undefined;
}

const KEYMAP = Symbol("@sohedra/svelte-opentui keymap");

/** The place of a layer in the order of a keymap's layers, for each keymap it was in. */
type Place = WeakMap<OpenTUIKeymap, LayerSlot["order"]>;

/** What `setKeymap` gives the components inside. */
interface GivenKeymap {
	keymapNow(): OpenTUIKeymap;
	/** Of the layers there are, in the order they were called. */
	readonly places: Set<Place>;
	/** The keymap in which each of `places` has its order. */
	placedIn: OpenTUIKeymap | null;
}

/**
 * Gives a keymap to this component and to all inside it. Call it while the component starts; pass a
 * function if another keymap can take its place later (`() => keymap`). A keymap hears keys until its
 * renderer ends, so make it where the app starts and not in a component, which may start again:
 * `render(App, { props: (renderer) => ({ keymap: createDefaultOpenTuiKeymap(renderer) }) })`.
 *
 * ```svelte
 * <script lang="ts">
 *   import { setKeymap } from "@sohedra/svelte-opentui/keymap";
 *
 *   let { keymap } = $props();
 *   setKeymap(() => keymap);
 * </script>
 * ```
 */
export function setKeymap(keymap: OpenTUIKeymap | (() => OpenTUIKeymap)): void {
	const given: GivenKeymap = {
		keymapNow: typeof keymap === "function" ? keymap : () => keymap,
		places: new Set(),
		placedIn: null,
	};
	setContext(KEYMAP, given);
}

function keymapInContext(): GivenKeymap {
	const given = getContext<GivenKeymap | undefined>(KEYMAP);
	if (given === undefined) throw sohedraError("no_keymap", {});
	return given;
}

/**
 * The keymap `setKeymap` gave, as `current`: to run a command (`dispatchCommand`), to listen to it, to
 * add to it. Read `current` when you use it: another keymap can take its place. Call `useKeymap` while
 * a component starts.
 *
 * ```ts
 * const keymap = useKeymap();
 * const save = () => keymap.current.dispatchCommand("save");
 * ```
 */
export function useKeymap(): { readonly current: OpenTUIKeymap } {
	const { keymapNow } = keymapInContext();
	return {
		get current() {
			return keymapNow();
		},
	};
}

/**
 * Registers a layer of the keymap while the component is mounted. The layer follows the state
 * `createLayer` reads. Call it while a component starts: of two layers with the same priority, the
 * one called later gets a key first.
 *
 * ```svelte
 * <script lang="ts">
 *   let { onsave, canSave } = $props();
 *   useBindings(() => ({
 *     enabled: canSave,
 *     commands: [{ name: "save", run: () => onsave() }],
 *     bindings: [{ key: "ctrl+s", cmd: "save" }],
 *   }));
 * </script>
 * ```
 */
export function useBindings(createLayer: () => BindingsLayer): void {
	const keepLayer = reserveLayer();
	onMount(() => keepLayer((keymap) => withTarget(createLayer(), keymap)));
}

/**
 * An attachment that registers a layer of the keymap for an element: its keys work while the focus
 * is on the element or inside it. The layer follows the state `createLayer` reads.
 *
 * ```svelte
 * <script lang="ts">
 *   const keys = keymapLayer(() => ({ bindings: [{ key: "d", cmd: remove }] }));
 * </script>
 *
 * <box focusable {@attach keys}></box>
 * ```
 *
 * Written in the markup, `{@attach keymapLayer(…)}`, it is called after all inside the element has
 * started, so its layer gets a key before theirs. Call it in the script when both bind the same key.
 */
export function keymapLayer(createLayer: () => KeymapLayer): (element: OpenTUIElement) => void {
	const keepLayer = reserveLayer();
	return (element) =>
		keepLayer((keymap) => withTarget({ ...createLayer(), target: element }, keymap));
}

/** The layer as the keymap takes it; undefined while its target is not on the screen. */
function withTarget(layer: BindingsLayer, keymap: OpenTUIKeymap): RegisteredLayer | undefined {
	const { target, targetMode, ...fields } = layer;
	if (!("target" in layer)) {
		if (targetMode !== undefined) throw sohedraError("keymap_target", { targetMode });
		return fields;
	}
	if (target === null || target === undefined) return undefined;
	const object = "renderable" in target ? objectOf(target, keymap) : target;
	return object === null || object.isDestroyed
		? undefined
		: { ...fields, target: object, targetMode };
}

/**
 * The object of `element`, as state. An element gets one when it comes on the screen, and may get
 * another. Before the focus can be in it, the keymap tells of a change: of the focus, or of its
 * layers when the old object was destroyed.
 */
function objectOf(element: OpenTUIElement, keymap: OpenTUIKeymap): Renderable | null {
	const { renderable } = element;
	const subscribe = createSubscriber((update) =>
		keymap.on("state", () => {
			if (element.renderable !== renderable) {
				untrack(update);
			}
		}),
	);
	subscribe();
	// Boundary: an element's type can't say that its object takes the focus; an inline one never does.
	return renderable as Renderable | null;
}

/** What an effect of `reserveLayer` keeps registered. */
interface Kept {
	keymap: OpenTUIKeymap;
	/** Undefined while the layer waits. */
	layer: RegisteredLayer | undefined;
}

/**
 * Takes the next place in the keymap's order of layers, which is why it runs while the component
 * starts. The function it returns keeps a layer there while the effect that calls it lives.
 */
function reserveLayer(): (read: (keymap: OpenTUIKeymap) => RegisteredLayer | undefined) => void {
	const given = keymapInContext();
	const { keymapNow, places } = given;
	const place: Place = new WeakMap();
	const reservedIn = untrack(keymapNow);
	places.add(place);
	onDestroy(() => places.delete(place));
	placeAll(given, reservedIn, place);
	return (read) => {
		// An attachment can be on several elements, each with a layer of its own in this place.
		let slotIn = reservedIn;
		let slot: LayerSlot = { order: place.get(slotIn)! };
		const replace = ({ keymap, layer }: Kept): void => {
			if (keymap !== slotIn) {
				layersOf(slotIn).replaceLayer(slot, undefined);
				placeAll(given, keymap, place);
				slotIn = keymap;
				slot = { order: place.get(keymap)! };
			}
			layersOf(slotIn).replaceLayer(slot, layer);
		};
		// The public form of an effect that follows state, for a module without runes.
		const follow = fromAction(
			(_element: EventTarget, first: Kept) => {
				replace(first);
				return {
					// The keymap calls its listeners meanwhile: what they read is not the layer's.
					update: (next: Kept) => untrack(() => replace(next)),
					destroy: () => void layersOf(slotIn).replaceLayer(slot, undefined),
				};
			},
			(): Kept => {
				const keymap = keymapNow();
				return { keymap, layer: withoutProxies(read(keymap)) };
			},
		);
		// Boundary: `fromAction` hands on an element, which this action doesn't use.
		untrack(() => follow(undefined as never));
	};
}

/**
 * Gives `place` its order in `keymap`. When another keymap takes the place of one, the effects run
 * from the inside out, so the first gives all places theirs in the order they were called.
 */
function placeAll(given: GivenKeymap, keymap: OpenTUIKeymap, place: Place): void {
	const missing = given.placedIn === keymap ? [place] : given.places;
	for (const each of missing) {
		if (!each.has(keymap)) {
			each.set(keymap, layersOf(keymap).createSlot().order);
		}
	}
	given.placedIn = keymap;
}

function hasEnded(keymap: OpenTUIKeymap): boolean {
	return keymap[KEYMAP_EXTENSION_CONTEXT]().host.isDestroyed;
}

type Layers = ReturnType<OpenTUIKeymap[typeof KEYMAP_EXTENSION_CONTEXT]>["layers"];
type LayerSlot = ReturnType<Layers["createSlot"]>;

/** What OpenTUI's own adapters use: `registerLayer` would move a layer that changed to the top. */
function layersOf(keymap: OpenTUIKeymap): Layers {
	return keymap[KEYMAP_EXTENSION_CONTEXT]().layers;
}

/**
 * `value` with a plain copy in place of each `$state` proxy in it. The keymap keeps a proxy as it
 * is, so nothing would read its fields for the effect to follow. Other objects stay the same ones:
 * the keymap compares them by identity to see that a layer did not change.
 */
function withoutProxies<T>(value: T, seen: Map<unknown, unknown> = new Map()): T {
	if (!isPlain(value)) return value;
	// Boundary: what is in `seen` for `value` has its type.
	if (seen.has(value)) return seen.get(value) as T;
	const copy: Record<string, unknown> = Array.isArray(value) ? ([] as never) : {};
	let isChanged = types.isProxy(value);
	seen.set(value, isChanged ? copy : value);
	for (const [key, field] of Object.entries(value)) {
		copy[key] = withoutProxies(field, seen);
		isChanged ||= copy[key] !== field;
	}
	seen.set(value, isChanged ? copy : value);
	// Boundary: the copy has the fields of `value`.
	return isChanged ? (copy as T) : value;
}

function isPlain(value: unknown): value is Record<string, unknown> {
	if (typeof value !== "object" || value === null) return false;
	const prototype: unknown = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === Array.prototype || prototype === null;
}

/** Makes the effect that calls it run again when the state of its keymap changes. */
const subscribers = new WeakMap<OpenTUIKeymap, () => void>();

function subscribeTo(keymap: OpenTUIKeymap): void {
	let subscribe = subscribers.get(keymap);
	if (subscribe === undefined) {
		// Asked in a `$derived`, the keymap may find a sequence out of date and tell of the change at
		// once. Svelte allows no change to state there, unless it is untracked.
		subscribe = createSubscriber((update) => keymap.on("state", () => untrack(update)));
		subscribers.set(keymap, subscribe);
	}
	subscribe();
}

/**
 * What `select` returns for the keymap, as reactive state: `current` is read anew when the keymap's
 * layers, its focus or its pending sequence change. Call it while a component starts.
 *
 * ```ts
 * const commands = useKeymapSelector((keymap) => keymap.getCommands({ visibility: "reachable" }));
 * ```
 */
export function useKeymapSelector<T>(select: (keymap: OpenTUIKeymap) => T): {
	readonly current: T;
} {
	return selected(select, undefined);
}

/** `atEnd` is what there is to read when the renderer ended before the first time. */
function selected<T>(
	select: (keymap: OpenTUIKeymap) => T,
	atEnd: { value: T } | undefined,
): { readonly current: T } {
	const { keymapNow } = keymapInContext();
	let last = atEnd;
	return {
		get current() {
			const keymap = keymapNow();
			// A cleanup may read this after the renderer's end, when the keymap throws at each call.
			if (last === undefined || !hasEnded(keymap)) {
				subscribeTo(keymap);
				last = { value: select(keymap) };
			}
			return last.value;
		},
	};
}

/** The keys that do something now, for hints: `current` follows the focus and the layers. */
export function useActiveKeys(options?: ActiveKeyOptions): {
	readonly current: readonly ActiveKey<Renderable, KeyEvent>[];
} {
	return selected((keymap) => keymap.getActiveKeys(options), { value: [] });
}

/** The keys pressed so far of a sequence such as `dd`: `current` is empty when there is none. */
export function usePendingSequence(): { readonly current: readonly KeySequencePart[] } {
	return selected((keymap) => keymap.getPendingSequence(), { value: [] });
}

/**
 * A condition for the `enabled` of a layer or a command that follows state by itself, so the layer
 * is not registered again when it changes. In a layer registered without `useBindings`, it is the
 * way to follow state.
 *
 * ```ts
 * useKeymap().current.registerLayer({ enabled: reactiveMatcher(() => mode === "normal"), bindings });
 * ```
 */
export function reactiveMatcher(read: () => unknown): ReactiveMatcher {
	const matches = (): boolean => Boolean(read());
	return {
		get: matches,
		subscribe(onChange) {
			let isFirst = true;
			const unsubscribe = untrack(() =>
				toStore(matches).subscribe(() => {
					// A store tells its value at once; the keymap asks for changes only.
					if (!isFirst) {
						onChange();
					}
				}),
			);
			isFirst = false;
			return unsubscribe;
		},
	};
}
