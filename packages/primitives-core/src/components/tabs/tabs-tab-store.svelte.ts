import { CollectionItem } from "../../foundation/collection/index.js";
import { ClaimedValue, type PlatformTypes, watch } from "../../foundation/kernel/index.js";
import type { TabsHighlightSource, TabsListStore } from "./tabs-list-store.svelte.js";
import type { TabsStore } from "./tabs-store.svelte.js";
import type {
	TabsRootChangeEventDetails,
	TabsTabMetadata,
	TabsTabState,
	TabsTabValue,
} from "./tabs-types.js";

/** The Tabs.Tab props the store reads. */
export interface TabsTabStoreProps {
	/** The tab's value. */
	readonly value: TabsTabValue;
	/** Whether the tab ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** The tab's id: its `id` prop, else a generated one. */
	readonly id: string;
}

/** What a tab is given once, when it is built. */
export interface TabsTabStoreDeps<T extends PlatformTypes> {
	/** The list the tab is in. */
	readonly list: TabsListStore<T>;
	/** Whether focus is inside the list now, read when the tab becomes active from outside it. */
	readonly highlightSource: () => TabsHighlightSource;
}

/**
 * A tab's state: active while the root's value is its own, and activated by a click, by a focus
 * with `activateOnFocus` (not one a secondary-button press caused) or by a press. It holds its
 * list's tab stop while highlighted, and takes it when it becomes active from outside the list.
 */
export class TabsTabStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => TabsTabStoreProps;
	readonly #list: TabsListStore<T>;
	readonly #highlightSource: () => TabsHighlightSource;
	/**
	 * Whether the tab was the first enabled one to render: it holds the tab stop before it registers
	 * (on the server, and until hydration) while no tab is selected.
	 */
	readonly #firstEnabled: boolean;

	// 2. Owned objects
	/** The tab's place in its list's roving tab stop. */
	readonly entry: CollectionItem<T, TabsTabMetadata>;
	/**
	 * The id the tab's element renders with, which its panel names: before the first effects run
	 * (on the server too), the id it was built with.
	 */
	readonly renderedId: ClaimedValue<string>;

	// 3. State
	// Bookkeeping nothing renders: a key went down on the tab (a highlight change that follows is
	// the roving tab stop's own), and a pointer press in progress, by the main button or not.
	#navigating = false;
	#pressing = false;
	#mainButton = false;

	// `$derived.by` because the inputs are assigned in the constructor, after these initialisers.
	/** Whether the tab ignores user interaction. */
	readonly disabled: boolean = $derived.by(() => this.#props().disabled ?? false);
	/** Whether the tab is active: the root's value is its own. */
	readonly active: boolean = $derived.by(() => this.#props().value === this.root.value);
	/** What the tab registers with its list. */
	readonly metadata: TabsTabMetadata = $derived.by(() => ({
		disabled: this.disabled,
		id: this.renderedId.current,
		value: this.#props().value,
	}));
	/** The id of the mounted panel the tab controls. */
	readonly panelId: string | undefined = $derived.by(() =>
		this.root.panelIdFor(this.#props().value),
	);
	/**
	 * The tab's tab index. Before it registers the list can't know which tab holds the tab stop:
	 * the active tab does when a tab is selected, else the first enabled tab in render order.
	 */
	readonly tabIndex: 0 | -1 = $derived.by(() => {
		if (this.entry.element !== null) {
			return this.#list.roving.tabIndex(this.entry.index);
		}
		const holds = this.root.value != null ? this.active : this.#firstEnabled;
		return holds ? 0 : -1;
	});
	/** Tabs.Tab's state. */
	readonly state: TabsTabState = $derived.by(() => ({
		disabled: this.disabled,
		active: this.active,
		orientation: this.root.orientation,
		tabActivationDirection: this.root.tabActivationDirection,
	}));

	/** Pure: reads no context. It takes its place in its list in render order. */
	constructor(props: () => TabsTabStoreProps, deps: TabsTabStoreDeps<T>) {
		this.#props = props;
		this.#list = deps.list;
		this.#highlightSource = deps.highlightSource;
		this.renderedId = new ClaimedValue<string>({ reserved: props().id, expected: () => true });
		this.entry = new CollectionItem<T, TabsTabMetadata>(() => ({ metadata: this.metadata }), {
			collection: deps.list.roving.collection,
		});
		this.#firstEnabled = !this.disabled && deps.list.roving.guessTabStop();
	}

	/** The tabs the tab belongs to. */
	get root(): TabsStore<T> {
		return this.#list.root;
	}

	/** The tab's id. */
	get id(): string {
		return this.#props().id;
	}

	/** Whether a click activates the tab: it is neither active nor disabled. */
	get clickActivates(): boolean {
		return !this.active && !this.disabled;
	}

	/**
	 * Whether focus activates the tab: with `activateOnFocus`, unless a press of a secondary button
	 * (a context menu, a middle click) is what focused it.
	 */
	get focusActivates(): boolean {
		return (
			this.clickActivates && this.#list.activateOnFocus && (!this.#pressing || this.#mainButton)
		);
	}

	// 4. Intents
	/** A click on the tab selects it, unless it is active or disabled. Returns whether it did. */
	click = (details: TabsRootChangeEventDetails<T>): boolean =>
		this.clickActivates && this.root.select(this.#props().value, details);

	/**
	 * The tab took focus: with `activateOnFocus` it selects itself, unless a secondary-button press
	 * focused it. Returns whether it did.
	 */
	focus = (details: TabsRootChangeEventDetails<T>): boolean =>
		this.focusActivates && this.root.select(this.#props().value, details);

	/**
	 * A pointer press began on the tab with `button`. Returns whether the press is tracked (the
	 * platform then reports its end with `pressEnded`).
	 */
	pressStarted = (button: number): boolean => {
		if (!this.clickActivates) {
			return false;
		}
		this.#pressing = true;
		this.#mainButton = button === 0;
		return true;
	};

	/** The tracked press ended or was canceled. */
	pressEnded = (): void => {
		this.#pressing = false;
		this.#mainButton = false;
	};

	/** A key went down on the tab: a highlight change that follows is the roving tab stop's own. */
	keyDown = (): void => {
		this.#navigating = true;
	};

	/**
	 * The tab at `index` (`-1` before it registers) keeps the list's tab stop on itself while
	 * active, after the value changed from outside the list; a change a key on it made is the
	 * roving tab stop's own.
	 */
	syncHighlight = (index: number, source: TabsHighlightSource): void => {
		if (this.#navigating) {
			this.#navigating = false;
			return;
		}
		if (this.active && this.#list.takesHighlight(index, this.disabled, source)) {
			this.#list.roving.highlight(index);
		}
	};

	// 5. Lifetime
	/**
	 * The tab stop follows the active tab when the value changes from outside the list. Called once
	 * by Tabs.Tab.
	 */
	connect(): void {
		this.renderedId.connect();
		// The list's tab stop moves to this tab when it becomes active from outside the list.
		watch(
			[
				() => this.active,
				() => (this.entry.element === null ? -1 : this.entry.index),
				() => this.#list.roving.highlightedIndex,
				() => this.disabled,
			],
			([, index]) => this.syncHighlight(index, this.#highlightSource()),
		);
	}
}
