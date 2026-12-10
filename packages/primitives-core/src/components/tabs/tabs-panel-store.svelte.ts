import { untrack } from "svelte";

import { CollectionItem } from "../../foundation/collection/index.js";
import type { PlatformTypes, Scheduler } from "../../foundation/kernel/index.js";
import { Presence } from "../../foundation/presence/index.js";
import type { TabsStore } from "./tabs-store.svelte.js";
import type { TabsPanelState, TabsTabValue } from "./tabs-types.js";

/** The Tabs.Panel props the store reads. */
export interface TabsPanelStoreProps {
	/** The value of the tab that shows the panel. */
	readonly value: TabsTabValue;
	/** Whether the panel stays rendered while hidden. */
	readonly keepMounted: boolean | undefined;
}

/** What a panel is given once, when it is built. */
export interface TabsPanelStoreDeps<T extends PlatformTypes> {
	/** The tabs the panel belongs to. */
	readonly root: TabsStore<T>;
	/** The panel's generated id. */
	readonly id: string;
	/** The platform's clock and frames, which time the presence. */
	readonly scheduler: Scheduler;
}

/**
 * A panel's state: open while its tab is active, its presence while it animates out, and its
 * place among the root's panels.
 */
export class TabsPanelStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => TabsPanelStoreProps;
	readonly #root: TabsStore<T>;
	readonly #id: string;

	// 2. Owned objects
	/** Whether the panel is mounted, and where its transition is. */
	readonly presence: Presence;
	/** The panel's place among the root's panels. */
	readonly entry: CollectionItem<T>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the panel's tab is active. */
	readonly open: boolean = $derived.by(() => this.#props().value === this.#root.value);
	/** Whether the panel stays rendered while hidden. */
	readonly keepMounted: boolean = $derived.by(() => this.#props().keepMounted ?? false);
	/** Whether the panel is hidden: it isn't mounted, or has finished animating out. */
	readonly hidden: boolean = $derived.by(() => !this.presence.mounted);
	/** Whether the panel renders: while mounted, or always with `keepMounted`. */
	readonly rendered: boolean = $derived.by(() => this.keepMounted || this.presence.mounted);
	/** The id of the tab that labels the panel. */
	readonly tabId: string | undefined = $derived.by(() => this.#root.tabIdFor(this.#props().value));
	/** Tabs.Panel's state. */
	readonly state: TabsPanelState = $derived.by(() => ({
		hidden: this.hidden,
		orientation: this.#root.orientation,
		tabActivationDirection: this.#root.tabActivationDirection,
		transitionStatus: this.presence.transitionStatus,
	}));

	/** Pure: reads no context. It takes its place among the panels in render order. */
	constructor(props: () => TabsPanelStoreProps, deps: TabsPanelStoreDeps<T>) {
		this.#props = props;
		this.#root = deps.root;
		this.#id = deps.id;
		this.presence = new Presence(() => ({ open: this.open }), { scheduler: deps.scheduler });
		this.entry = new CollectionItem<T>(() => ({ metadata: null }), {
			collection: deps.root.panels,
		});
	}

	/** The panel's id. */
	get id(): string {
		return this.#id;
	}

	// 5. Lifetime
	/**
	 * The presence, and the panel's id registered with the root while it is shown (or kept
	 * mounted), so its tab's `aria-controls` names it. Called once by Tabs.Panel.
	 */
	connect(): void {
		this.presence.connect();
		// The root knows the panel's id while the panel is shown or kept mounted.
		$effect(() => {
			if (this.hidden && !this.keepMounted) {
				return;
			}
			const value = this.#props().value;
			return untrack(() => this.#root.registerPanel(value, this.#id));
		});
	}
}
