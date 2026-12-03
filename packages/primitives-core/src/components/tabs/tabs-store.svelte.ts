import { untrack } from "svelte";

import { type CollectionEntry, CollectionStore } from "../../foundation/collection/index.js";
import {
	type Bound,
	callUser,
	CommittedValue,
	Controllable,
	createChangeEventDetails,
	type OrderService,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	watch,
} from "../../foundation/kernel/index.js";
import { getActivationDirection, type TabPlacement } from "./tabs-rules.js";
import type {
	TabsRootChangeEventDetails,
	TabsRootChangeEventReason,
	TabsRootOrientation,
	TabsRootState,
	TabsTabActivationDirection,
	TabsTabMetadata,
	TabsTabValue,
} from "./tabs-types.js";

/** The Tabs.Root props the store reads. */
export interface TabsStoreProps<T extends PlatformTypes> {
	/** The value of the tab initially active. */
	readonly defaultValue: TabsTabValue;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: TabsTabValue, details: TabsRootChangeEventDetails<T>) => void)
		| undefined;
	/** The axis the tabs are laid out along. */
	readonly orientation: TabsRootOrientation | undefined;
}

/** What a tabs root is given once, when it is built. */
export interface TabsStoreDeps<T extends PlatformTypes> {
	/** The `value` binding. */
	readonly value: Bound<TabsTabValue>;
	/** Where `tab` sits now (web: its bounding rectangle's left and top). */
	readonly placement: (tab: T["element"]) => TabPlacement;
	/** The platform's event for a change no native event caused (an automatic selection). */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
	/** The platform's document order, which sorts the panels. */
	readonly order: OrderService<T>;
}

/** A registered tab: its element and what it registered with. */
export interface TabsTabEntry<T extends PlatformTypes> {
	/** The tab's element. */
	readonly element: T["element"];
	/** What the tab registered with its list. */
	readonly metadata: TabsTabMetadata;
}

/** The tabs a list registered (its roving tab stop's collection), as the root reads them. */
export interface TabsTabSource<T extends PlatformTypes> {
	/** The registered tabs in document order. */
	readonly entries: readonly CollectionEntry<T, TabsTabMetadata>[];
}

const NO_TABS: readonly never[] = Object.freeze([]);

/** The value and direction of a committed selection. */
interface CommittedSelection {
	readonly previousValue: TabsTabValue;
	readonly direction: TabsTabActivationDirection;
}

/**
 * A tabs widget's state: the selected value (with the automatic fallback of an uncontrolled root
 * when its tab is disabled or missing), the direction the selection moved in, and the links
 * between tabs and panels.
 */
export class TabsStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => TabsStoreProps<T>;
	readonly #placement: TabsStoreDeps<T>["placement"];
	readonly #changeEvent: TabsStoreDeps<T>["changeEvent"];

	// 2. Owned objects
	/** The selected value: the `value` binding when controlled, else the store's own. */
	readonly #value: Controllable<TabsTabValue>;
	/** The panels, for their index. */
	readonly panels: CollectionStore<T>;
	/** The value and direction of the last committed selection. */
	readonly #committed: CommittedValue<CommittedSelection>;

	// 3. State
	/** The list whose tabs the root reads. */
	#tabSource: TabsTabSource<T> | null = $state.raw(null);
	/** The mounted panels' ids by value. */
	#panelIds: ReadonlyMap<TabsTabValue, string> = $state.raw(new Map());
	// Bookkeeping nothing renders: the automatic selection's history.
	readonly #controlled: boolean;
	readonly #initialDefault: TabsTabValue;
	#notifyInitial: boolean;
	#honorDisabledDefault: boolean;
	#didRegisterTabs = false;

	// `$derived.by` because `#props` is assigned in the constructor, after these initialisers.
	/** The axis the tabs are laid out along. */
	readonly orientation: TabsRootOrientation = $derived.by(
		() => this.#props().orientation ?? "horizontal",
	);
	/** The registered tabs, in order. */
	readonly tabs: readonly TabsTabEntry<T>[] = $derived.by(() => {
		const entries = this.#tabSource?.entries;
		if (!entries || entries.length === 0) {
			return NO_TABS;
		}
		return entries.flatMap((entry) => {
			const metadata = entry.registration.metadata;
			return metadata ? [{ element: entry.element, metadata }] : [];
		});
	});
	/**
	 * The direction the selection moved in. Computed as soon as the value changes, so the parts
	 * see it in the same update; committed once the update has run.
	 */
	readonly tabActivationDirection: TabsTabActivationDirection = $derived.by(() => {
		const { previousValue, direction } = this.#committed.current;
		const value = this.value;
		return previousValue === value ? direction : this.#direction(previousValue, value);
	});
	/** Tabs.Root's state. */
	readonly state: TabsRootState = $derived.by(() => ({
		orientation: this.orientation,
		tabActivationDirection: this.tabActivationDirection,
	}));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => TabsStoreProps<T>, deps: TabsStoreDeps<T>) {
		this.#props = props;
		this.#placement = deps.placement;
		this.#changeEvent = deps.changeEvent;
		const given = untrack(() => deps.value.value);
		const defaultValue = untrack(() => props().defaultValue);
		this.#controlled = given !== undefined;
		this.#notifyInitial = defaultValue === undefined;
		this.#honorDisabledDefault = defaultValue !== undefined;
		this.#initialDefault = defaultValue === undefined ? 0 : defaultValue;
		this.#value = new Controllable<TabsTabValue>({
			source: deps.value,
			default: () => {
				const fallback = props().defaultValue;
				return fallback === undefined ? 0 : fallback;
			},
			name: "Tabs",
			state: "value",
		});
		this.#committed = new CommittedValue<CommittedSelection>({
			initial: { previousValue: untrack(() => this.#value.current), direction: "none" },
		});
		this.panels = new CollectionStore<T>({ order: deps.order });
	}

	/** The value of the active tab; `null` when none is. */
	get value(): TabsTabValue {
		return this.#value.current;
	}

	/** The element of the tab with `value`, or `null`. */
	tabElement(value: TabsTabValue): T["element"] | null {
		return this.tabs.find((tab) => tab.metadata.value === value)?.element ?? null;
	}

	/** The id of the tab a panel with `value` is labelled by. */
	tabIdFor(value: TabsTabValue): string | undefined {
		return this.tabs.find((tab) => tab.metadata.value === value)?.metadata.id;
	}

	/** The id of the mounted panel a tab with `value` controls. */
	panelIdFor(value: TabsTabValue): string | undefined {
		return this.#panelIds.get(value);
	}

	// 4. Intents
	/**
	 * The user selected a tab: the details get the direction the selection moves in, then
	 * `onValueChange` runs first and may cancel. Returns whether the value changed.
	 */
	select = (next: TabsTabValue, details: TabsRootChangeEventDetails<T>): boolean =>
		untrack(() => {
			details.activationDirection = this.#direction(this.value, next);
			return this.#value.set(next, details, this.#props().onValueChange);
		});

	/** The list whose tabs the root reads. Returns the release function. */
	attachTabs = (source: TabsTabSource<T>): (() => void) => {
		this.#tabSource = source;
		return () => {
			if (untrack(() => this.#tabSource) === source) {
				this.#tabSource = null;
			}
		};
	};

	/**
	 * A panel with `value` and `id` is shown. Returns the release function, which leaves a later
	 * panel with the same value alone.
	 */
	registerPanel = (value: TabsTabValue, id: string): (() => void) => {
		untrack(() => {
			const next = new Map(this.#panelIds);
			next.set(value, id);
			this.#panelIds = next;
		});
		return () => {
			untrack(() => {
				if (this.#panelIds.get(value) !== id) {
					return;
				}
				const next = new Map(this.#panelIds);
				next.delete(value);
				this.#panelIds = next;
			});
		};
	};

	#direction(previousValue: TabsTabValue, value: TabsTabValue): TabsTabActivationDirection {
		const oldTab = this.tabElement(previousValue);
		const newTab = this.tabElement(value);
		return getActivationDirection(
			previousValue,
			value,
			this.orientation,
			oldTab == null ? null : this.#placement(oldTab),
			newTab == null ? null : this.#placement(newTab),
		);
	}

	// An automatic change: the value is written first (a throwing handler can't cancel it), the
	// direction resets, and `onValueChange` hears of it with details it can't cancel.
	#commitAutomatic(value: TabsTabValue, reason: TabsRootChangeEventReason): void {
		this.#value.assign(value);
		this.#committed.commit({ previousValue: value, direction: "none" });
		this.#notify(value, reason);
		this.#notifyInitial = false;
	}

	#notify(value: TabsTabValue, reason: TabsRootChangeEventReason): void {
		const details = createChangeEventDetails<
			TabsRootChangeEventReason,
			{ activationDirection: TabsTabActivationDirection },
			T
		>(reason, this.#changeEvent(), undefined, { activationDirection: "none" });
		callUser(this.#props().onValueChange, value, details as TabsRootChangeEventDetails<T>);
	}

	/**
	 * An uncontrolled root keeps a selectable value (the automatic fallback): a disabled or missing
	 * selection moves to the first enabled tab (`null` without one), and an implicit initial
	 * selection is announced once. An explicit `defaultValue` may point at a disabled tab until it
	 * has been valid once.
	 */
	#reconcile(tabs: readonly TabsTabEntry<T>[], value: TabsTabValue): void {
		if (this.#controlled) {
			return;
		}
		if (tabs.length === 0) {
			if (this.#didRegisterTabs && value !== null) {
				this.#commitAutomatic(null, REASONS.missing);
			}
			return;
		}
		this.#didRegisterTabs = true;
		const selected = tabs.find((tab) => tab.metadata.value === value)?.metadata;
		const selectionIsDisabled = selected?.disabled ?? false;
		const selectionIsMissing = selected == null && value !== null;
		if (!selectionIsDisabled && value === this.#initialDefault) {
			this.#honorDisabledDefault = false;
		}
		if (this.#honorDisabledDefault && selectionIsDisabled && value === this.#initialDefault) {
			return;
		}
		if (selectionIsDisabled || selectionIsMissing) {
			const fallback = tabs.find((tab) => !tab.metadata.disabled)?.metadata.value ?? null;
			if (value === fallback) {
				this.#notifyInitial = false;
				return;
			}
			let reason: TabsRootChangeEventReason = REASONS.missing;
			if (this.#notifyInitial) {
				reason = REASONS.initial;
			} else if (selectionIsDisabled) {
				reason = REASONS.disabled;
			}
			this.#commitAutomatic(fallback, reason);
			return;
		}
		if (this.#notifyInitial && selected != null) {
			this.#notifyInitial = false;
			this.#notify(value, REASONS.initial);
		}
	}

	// 5. Lifetime
	/**
	 * Development warnings, the automatic selection of an uncontrolled root, and committing the
	 * activation direction after each update. Called once by Tabs.Root.
	 */
	connect(): void {
		this.#value.connect();
		// An uncontrolled root's selection follows its tabs: the automatic fallback.
		watch([() => this.tabs, () => this.value], ([tabs, value]) =>
			untrack(() => this.#reconcile(tabs, value)),
		);
		// The direction is committed after each update. A tab added and selected in one update may
		// not be registered yet: the previous value stays until it is.
		this.#committed.follow(() => {
			const committed = this.#committed.current;
			const value = this.value;
			const direction = this.tabActivationDirection;
			const incomplete =
				committed.previousValue !== value &&
				committed.previousValue != null &&
				value != null &&
				this.tabElement(value) == null;
			const previousValue = incomplete ? committed.previousValue : value;
			const unchanged =
				previousValue === committed.previousValue && direction === committed.direction;
			return unchanged ? committed : { previousValue, direction };
		});
	}
}
