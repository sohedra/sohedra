import { createSlotRegistry } from "@opentui/core";
import type {
	CliRenderer,
	Plugin,
	PluginContext,
	PluginErrorEvent,
	ResolvedSlotClaim,
	ResolvedSlotRenderer,
	SlotMode,
	SlotRegistry,
	SlotRegistryOptions,
	SlotTree,
	SlotTreeErrorEvent,
} from "@opentui/core";
import { getContext, setContext } from "svelte";
import type { Component, Snippet } from "svelte";
import { createSubscriber } from "svelte/reactivity";

import renderer from "../elements/renderer.ts";
import {
	asComponent,
	effectPre,
	inBoundary,
	isSnippet,
	mergeProps,
	restProps,
	showBetweenMarks,
	showEach,
	showKeyed,
	showSnippet,
} from "../elements/svelte-internal.ts";
import { watchTree } from "../elements/tree-node.ts";
import type { TreeNode } from "../elements/tree-node.ts";
import { isBlank, sohedraError } from "../shared/index.ts";

/** The props a slot has for itself, and `context`, which a plugin's component gets from the host. */
type ReservedProp = "name" | "mode" | "children" | "context";

/**
 * The slots of an app: the props of each, by its name. As a bound, `T extends SlotMap<T>`, it takes
 * an `interface` too. A slot's own props can't be named `name`, `mode`, `children` or `context`.
 */
export type SlotMap<TSlots = Record<string, object>> = {
	[Name in keyof TSlots]: [keyof TSlots[Name] & ReservedProp] extends [never]
		? object
		: `The slot can't have a prop named "${keyof TSlots[Name] & ReservedProp}"`;
};

/**
 * What a plugin's function returns for a slot: a component, a snippet, or nothing. A component gets
 * `Props`, a snippet `Args`.
 */
export type SlotContent<
	// oxlint-disable-next-line typescript/no-explicit-any -- the content of any slot
	Props extends Record<string, any> = any,
	// oxlint-disable-next-line typescript/no-explicit-any -- as above
	Args extends unknown[] = any,
> =
	// oxlint-disable-next-line typescript/no-explicit-any -- whatever its exports and bindings are
	Component<Props, any, any> | Snippet<Args> | null | undefined;

/**
 * A plugin of a registry that `createSvelteSlotRegistry` made.
 *
 * ```ts
 * registry.register({ id: "clock", slots: { statusbar: () => Clock } });
 * ```
 *
 * The function gets the host's context and the slot's props, and may choose by them. The component it
 * returns gets the slot's props, and the host's context as `context`. A snippet, which a component can
 * export from its `<script module>`, gets the context and the props.
 */
export interface SveltePlugin<
	TSlots extends SlotMap<TSlots>,
	TContext extends PluginContext = PluginContext,
> extends Plugin<SlotContent, TSlots, TContext> {
	slots: {
		[Name in keyof TSlots]?: (
			context: Readonly<TContext>,
			props: TSlots[Name],
		) => SlotContent<
			TSlots[Name] & { context: Readonly<TContext> },
			[context: Readonly<TContext>, props: TSlots[Name]]
		>;
	};
}

/** The registry of a renderer's Svelte plugins. */
export interface SvelteSlotRegistry<
	TSlots extends SlotMap<TSlots>,
	TContext extends PluginContext = PluginContext,
> extends SlotRegistry<SlotContent, TSlots, TContext> {
	/** Adds a plugin, and returns what removes it. */
	register(plugin: SveltePlugin<TSlots, TContext>): () => void;
}

type Registry<TSlots extends SlotMap<TSlots>, TContext extends PluginContext> = SlotRegistry<
	SlotContent,
	TSlots,
	TContext
>;

/**
 * The registry of a renderer's Svelte plugins: calling it again returns the same one, and `context`
 * must be the same object. For a second registry, use `createSlotRegistry` from `@opentui/core` with
 * a key of its own.
 */
export function createSvelteSlotRegistry<
	TSlots extends SlotMap<TSlots>,
	TContext extends PluginContext = PluginContext,
>(
	renderer: CliRenderer,
	context: TContext,
	options: SlotRegistryOptions = {},
): SvelteSlotRegistry<TSlots, TContext> {
	return createSlotRegistry(renderer, "svelte:slot-registry", context, options);
}

/** What a slot does besides showing its plugins. */
export interface SlotOptions {
	/** Shown in place of a plugin that failed. */
	pluginFailurePlaceholder?: Snippet<[failure: PluginErrorEvent]> | undefined;
}

/** The props of a slot that `createSlot` made: its name, and what that slot gives its plugins. */
export type BoundSlotProps<TSlots extends SlotMap<TSlots>> = {
	[Name in keyof TSlots]: {
		name: Name;
		/**
		 * `"append"` (the default) shows the plugins after the children, `"replace"` in place of them,
		 * and `"single_winner"` shows the first plugin only. The last two show the children while the
		 * plugins show nothing.
		 */
		mode?: SlotMode | undefined;
		children?: Snippet | undefined;
	} & TSlots[Name];
}[keyof TSlots];

/** What `showSlot` is given: the slot's own props go beside these. */
interface ShownSlot extends SlotOptions {
	// oxlint-disable-next-line typescript/no-explicit-any -- inside, a slot shows the plugins of any registry
	registry: SlotRegistry<SlotContent, any, any>;
	name: string;
	mode?: SlotMode | undefined;
	children?: Snippet | undefined;
}

const SLOT_PROPS: ReadonlySet<string> = new Set([
	"name",
	"mode",
	"children",
	"$$slots",
	"$$events",
	"$$legacy",
]);

type Entry = ResolvedSlotRenderer<SlotContent, object>;

/**
 * The component that shows what the plugins of `registry` add, for the slot its `name` says. An error
 * in one plugin's content goes to the registry and leaves the others.
 */
export function createSlot<
	TSlots extends SlotMap<TSlots>,
	TContext extends PluginContext = PluginContext,
>(
	registry: Registry<TSlots, TContext>,
	options: SlotOptions = {},
): Component<BoundSlotProps<TSlots>> {
	return (anchor, props) => {
		// Boundary: inside, a slot's name is any text.
		const own = props as Pick<ShownSlot, "name" | "mode" | "children">;
		const slot: ShownSlot = {
			registry,
			get pluginFailurePlaceholder() {
				return options.pluginFailurePlaceholder;
			},
			get name() {
				return own.name;
			},
			get mode() {
				return own.mode;
			},
			get children() {
				return own.children;
			},
		};
		asComponent(props, () => {
			showBetweenMarks(anchor, (fragment) => showSlot(fragment, slot, props));
		});
		return {};
	};
}

function showSlot(fragment: TreeNode, props: ShownSlot, given: object): void {
	const own = restProps(given, SLOT_PROPS);
	const host = {
		get context() {
			return props.registry.context;
		},
	};
	const ownAndHost = mergeProps(host, own);
	const end = fragment.lastChild!;
	const start = addMark(fragment, end);

	let entries: Entry[] = [];
	const resolve = (): Entry[] => {
		const { registry, name, mode } = props;
		follow(registry);
		const all: Entry[] = registry.resolveEntries(name);
		const shown = mode === "single_winner" ? all.slice(0, 1) : all;
		// The registry makes new objects each time; the same one keeps a plugin's content.
		entries = shown.map(
			({ id, renderer: render }) =>
				entries.find((entry) => entry.id === id && entry.renderer === render) ?? {
					id,
					renderer: render,
				},
		);
		return entries;
	};
	showEach(end, resolve, (place, entry) => {
		showContribution(place, entry, {
			content: () => entry.renderer(host.context, own),
			props: ownAndHost,
			args: [() => host.context, () => own],
			placeholder: () => props.pluginFailurePlaceholder,
			report: (error, phase) =>
				props.registry.reportPluginError({
					pluginId: entry.id,
					slot: props.name,
					phase: phase === "render" ? "render" : "error_placeholder",
					source: "svelte",
					error,
				}),
		});
	});

	const showsPlugins = (): boolean =>
		entries.some((entry) => placeholderDue.has(entry)) || hasOutput(start, end);
	const followOutput = outputFollower(end, showsPlugins);
	const showsChildren = (): boolean => {
		if ((props.mode ?? "append") === "append") return true;
		resolve();
		return !followOutput();
	};
	// After the plugins, since it asks what they show.
	showSnippet(start, () => (showsChildren() ? props.children : null));
}

/** Whether anything is on the screen between two marks. */
function hasOutput(start: TreeNode, end: TreeNode): boolean {
	for (let node = start.nextSibling; node !== null && node !== end; node = node.nextSibling) {
		if (node.kind === "element") return true;
		if (node.kind === "text" && !isBlank(node.text)) return true;
	}
	return false;
}

/** `look` as state: what it returns may change with the siblings of `end`. */
function outputFollower(end: TreeNode, look: () => boolean): () => boolean {
	let known = false;
	const subscribe = createSubscriber((update) => {
		let isQueued = false;
		return watchTree((parent) => {
			if (parent !== end.parent || isQueued) return;
			isQueued = true;
			// Svelte lets no state change while it changes the tree.
			queueMicrotask(() => {
				isQueued = false;
				if (look() !== known) {
					update();
				}
			});
		});
	});
	return () => {
		subscribe();
		known = look();
		return known;
	};
}

const subscriptions = new WeakMap<object, () => void>();

/** What runs now runs again when `source`, a registry or a slot tree, changes. */
function follow(source: { subscribe(listener: () => void): () => void }): void {
	let subscribe = subscriptions.get(source);
	if (subscribe === undefined) {
		// Svelte's {#each} breaks when its list changes while Svelte makes its items or takes one away. A
		// slot that comes or goes there changes the claims of its tree.
		subscribe = createSubscriber((update) => source.subscribe(() => queueMicrotask(update)));
		subscriptions.set(source, subscribe);
	}
	subscribe();
}

/** What one plugin adds to a slot. */
interface Contribution<Failure> {
	/** Asks the plugin. What it reads of the slot's props makes it be asked again. */
	content(): SlotContent;
	/** The props of a component. */
	readonly props: object;
	/** The arguments of a snippet. */
	readonly args: (() => unknown)[];
	/** What stands in for content that failed. */
	placeholder(): Snippet<[Failure]> | undefined;
	report(error: unknown, phase: "render" | "placeholder"): Failure;
}

/** The entries that failed, and whose placeholder Svelte shows a moment later. */
const placeholderDue = new WeakSet<object>();

/** Shows one plugin's content in a boundary of its own, so its error leaves the others. */
function showContribution<Failure>(
	anchor: object,
	entry: object,
	{ content, props, args, placeholder, report }: Contribution<Failure>,
): void {
	let failure: Failure;
	const showPlaceholder = (place: object): void => {
		placeholderDue.delete(entry);
		const onerror = (error: unknown): void => void report(error, "placeholder");
		// The marks stay when the placeholder fails, so the slot hears that it is there.
		showBetweenMarks(place, (fragment) => {
			inBoundary(fragment.lastChild!, { onerror }, (inside) => {
				showSnippet(inside, placeholder, () => failure);
			});
		});
	};
	let current: SlotContent;
	let thrown: { readonly error: unknown } | null = null;
	// Outside the boundary, so that a plugin that failed is asked again when what it read changes.
	const ask = (): unknown => {
		thrown = null;
		try {
			current = content();
			return current;
		} catch (error) {
			thrown = { error };
			return thrown;
		}
	};
	const showAnswer = (place: object): void => {
		inBoundary(
			place,
			{
				onerror(error) {
					failure = report(error, "render");
				},
				failed: showPlaceholder,
			},
			(inside) => {
				try {
					if (thrown !== null) throw thrown.error;
					showContent(inside, current, { props, args });
				} catch (error) {
					placeholderDue.add(entry);
					throw error;
				}
			},
		);
	};
	// The boundary needs a mark of its own: Svelte drops the one a new {#key} gives it.
	showKeyed(anchor, ask, (place) => {
		showBetweenMarks(place, (fragment) => showAnswer(fragment.lastChild!));
	});
}

function showContent(
	anchor: object,
	content: SlotContent,
	{ props, args }: Pick<Contribution<unknown>, "props" | "args">,
): void {
	if (content === null || content === undefined) return;
	if (typeof content !== "function") throw sohedraError("slot_content", { got: typeof content });
	if (isSnippet(content)) {
		showSnippet(anchor, () => content, ...args);
	} else {
		// Boundary: this is how Svelte calls a component; its types know only markup.
		(content as unknown as (anchor: object, props: object) => void)(anchor, props);
	}
}

/** Puts a mark before `next`, for a block to show its content before. */
function addMark(fragment: TreeNode, next: TreeNode): TreeNode {
	const mark = renderer.createComment("");
	renderer.insert(fragment, mark, next);
	return mark;
}

/** What each slot of a tree gives its claims, by its path. */
type SlotInputs<TSlots> = { [Path in keyof TSlots]: object };

/** The props of a slot that `createTreeSlot` made. */
export type TreeSlotProps<TSlots extends SlotInputs<TSlots>> = {
	[Path in keyof TSlots]: {
		/** Where the slot is in the tree: `"footer.status"` goes inside the slot `"footer"`. */
		path: Path;
		children?: Snippet | undefined;
	} & ({} extends TSlots[Path] ? { input?: TSlots[Path] } : { input: TSlots[Path] });
}[keyof TSlots];

/** What the slots of a tree do besides showing their claims. */
export interface TreeSlotOptions<TSlots extends SlotInputs<TSlots>> {
	/** Shown in place of a claim that failed. */
	placeholder?: Snippet<[failure: SlotTreeErrorEvent<SlotContent, TSlots>]> | undefined;
}

// oxlint-disable-next-line typescript/no-explicit-any -- inside, a path is any text, with any input
type AnySlots = any;
type Tree = SlotTree<SlotContent, AnySlots>;
type Claim = ResolvedSlotClaim<SlotContent, AnySlots>;

/** The slot around a component, which the path of a slot in it must extend. */
const PARENT = Symbol("@sohedra/svelte-opentui tree slot");

/**
 * A slot component for `tree`, OpenTUI's `SlotTree`. Plugins claim a place at a slot's path: before or
 * after the slot, first or last among its children, or instead of them. A claim's `render` returns a
 * component, which gets the slot's `input` as its props, or a snippet, which gets it whole.
 *
 * ```ts
 * const tree = new SlotTree<SlotContent, { footer: { user: string } }>();
 * const TreeSlot = createTreeSlot(tree); // <TreeSlot path="footer" input={{ user }}>…</TreeSlot>
 * tree.owner("clock").claim({ append: "footer", render: () => Clock });
 * ```
 */
export function createTreeSlot<TSlots extends SlotInputs<TSlots>>(
	tree: SlotTree<SlotContent, TSlots>,
	options: TreeSlotOptions<TSlots> = {},
): Component<TreeSlotProps<TSlots>> {
	return (anchor, props) => {
		// Boundary: inside, a path is any text, and so is what it gives.
		const slot = props as { path: string; input?: object; children?: Snippet };
		const { placeholder } = options as TreeSlotOptions<AnySlots>;
		// Another path is another slot.
		showKeyed(
			anchor,
			() => slot.path,
			(place) => {
				showBetweenMarks(place, (fragment) => {
					showTreeSlot(fragment, slot, { tree, placeholder });
				});
			},
		);
		return {};
	};
}

function showTreeSlot(
	fragment: TreeNode,
	slot: { readonly path: string; readonly input?: object; readonly children?: Snippet },
	{ tree, placeholder }: { tree: Tree } & TreeSlotOptions<AnySlots>,
): void {
	const { path } = slot;
	const parent = getContext<{ tree: Tree; path: string } | undefined>(PARENT);
	const release = tree.mount(path, parent?.tree === tree ? { within: parent.path } : {});
	// The path is mounted for as long as the slot shows.
	effectPre(() => release);

	const placed = () => {
		follow(tree);
		return tree.placed(path);
	};
	const input = mergeProps({}, () => slot.input ?? {});
	const showClaim = (place: object, claim: Claim): void => {
		const show = (inside: object): void =>
			showContribution(inside, claim, {
				content: () => claim.claim.render(input),
				props: input,
				args: [() => input],
				placeholder: () => placeholder,
				report: (error, phase) => tree.reportError(claim, path, error, phase),
			});
		// A claim before this one in the list may have shown the slot this one is for.
		showSnippet(place, () => (isPlaced(placed(), claim) ? show : null));
	};

	const end = fragment.lastChild!;
	const beforeSlot = addMark(fragment, end);
	const slotEnd = addMark(fragment, end);
	const showReplacement = (place: object): void => {
		showEach(place, () => [placed().replace].filter((claim) => claim !== undefined), showClaim);
	};
	const showChildren = (place: object): void => {
		showBetweenMarks(place, (inside) => {
			const last = inside.lastChild!;
			const beforeChildren = addMark(inside, last);
			const childrenEnd = addMark(inside, last);
			// The children first: a slot in them takes its claims, which this one would show otherwise.
			showSnippet(childrenEnd, () => slot.children);
			showEach(beforeChildren, () => [...placed().prepend], showClaim);
			showEach(last, () => [...placed().append], showClaim);
		});
	};
	asComponent(slot, () => {
		setContext(PARENT, { tree, path });
		showSnippet(slotEnd, () => (placed().replace === undefined ? showChildren : showReplacement));
	});
	showEach(beforeSlot, () => [...placed().before], showClaim);
	showEach(end, () => [...placed().after], showClaim);
}

function isPlaced(placed: ReturnType<Tree["placed"]>, claim: Claim): boolean {
	const { before, prepend, append, after, replace } = placed;
	return claim === replace || [before, prepend, append, after].some((list) => list.includes(claim));
}
