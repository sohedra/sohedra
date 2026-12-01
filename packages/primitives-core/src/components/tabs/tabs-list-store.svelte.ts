import { untrack } from "svelte";

import { RovingFocus } from "../../foundation/composite/index.js";
import type { OrderService, PlatformTypes, TextDirection } from "../../foundation/kernel/index.js";
import type { TabsStore } from "./tabs-store.svelte.js";
import type { TabsListState, TabsTabMetadata } from "./tabs-types.js";

/** The Tabs.List props the store reads. */
export interface TabsListStoreProps {
	/** Whether a tab that takes focus from the arrow keys becomes active. */
	readonly activateOnFocus: boolean | undefined;
	/** Whether the arrow keys wrap around the ends. */
	readonly loopFocus: boolean | undefined;
	/** The text direction: Left and Right swap in `rtl`. */
	readonly direction: TextDirection;
}

/** What a tab list is given once, when it is built. */
export interface TabsListStoreDeps<T extends PlatformTypes> {
	/** The tabs the list belongs to. */
	readonly root: TabsStore<T>;
	/** The platform's document order, which sorts the tabs. */
	readonly order: OrderService<T>;
}

/** What the platform knows when the selected tab may take the tab stop. */
export interface TabsHighlightSource {
	/** Whether focus is inside the tab list (web: the document's active element is in it). */
	readonly focusWithinList: boolean;
}

// Disabled tabs stay focusable: navigation skips none of them.
const NO_DISABLED_INDICES: readonly number[] = Object.freeze([]);

/**
 * A tab list's roving tab stop between its tabs, with Home and End, along the root's
 * orientation. Its tabs register with `roving.collection`, which the root reads as its tabs.
 */
export class TabsListStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => TabsListStoreProps;
	readonly #root: TabsStore<T>;

	// 2. Owned objects
	/** The roving tab stop between the tabs. */
	readonly roving: RovingFocus<T, TabsTabMetadata>;

	// 3. Public state
	/** The list's element, which the indicator measures against. */
	#element: T["element"] | null = $state.raw(null);
	/** Bumped when the list or a tab resizes, for parts that measure them (the indicator). */
	#layoutVersion = $state(0);

	// `$derived.by` because the inputs are assigned in the constructor, after these initialisers.
	/** Whether a tab that takes focus from the arrow keys becomes active. */
	readonly activateOnFocus: boolean = $derived.by(() => this.#props().activateOnFocus ?? false);
	/** Tabs.List's state. */
	readonly state: TabsListState = $derived.by(() => this.#root.state);

	/** Pure: reads no context. */
	constructor(props: () => TabsListStoreProps, deps: TabsListStoreDeps<T>) {
		this.#props = props;
		const root = deps.root;
		this.#root = root;
		this.roving = new RovingFocus<T, TabsTabMetadata>(
			() => ({
				rtl: props().direction === "rtl",
				disabled: false,
				orientation: root.orientation,
				loopFocus: props().loopFocus ?? true,
				homeAndEnd: true,
				disabledIndices: NO_DISABLED_INDICES,
			}),
			{ order: deps.order, modifierKeys: [] },
		);
	}

	/** The tabs the list belongs to. */
	get root(): TabsStore<T> {
		return this.#root;
	}

	/** The list's element, once attached. */
	get element(): T["element"] | null {
		return this.#element;
	}

	/** A version that changes whenever the list or one of its tabs resizes. */
	get layoutVersion(): number {
		return this.#layoutVersion;
	}

	/**
	 * Whether the selected tab at `index` takes the tab stop after the value changed from outside:
	 * not while focus is inside the list (navigation goes on from the focused tab), and never for
	 * a disabled tab (the tab stop stays on an enabled one).
	 */
	takesHighlight(index: number, disabled: boolean, source: TabsHighlightSource): boolean {
		return (
			index > -1 && this.roving.highlightedIndex !== index && !source.focusWithinList && !disabled
		);
	}

	// 4. Intents
	/** The list's element was attached. Returns the release function. */
	attachElement = (element: T["element"]): (() => void) => {
		this.#element = element;
		return () => {
			if (untrack(() => this.#element) === element) {
				this.#element = null;
			}
		};
	};

	/** The list or a tab resized. */
	layoutChanged = (): void => {
		this.#layoutVersion += 1;
	};

	// 5. Lifetime
	/** The root reads this list's tabs while the list is mounted. Called once by Tabs.List. */
	connect(): void {
		// The root reads the tabs registered with this list while it is mounted.
		$effect(() => this.#root.attachTabs(this.roving.collection));
	}
}
