import type { CollectionEntry } from "../../foundation/collection/index.js";
import type {
	ChangeEventDetails,
	Orientation,
	PlatformTypes,
	REASONS,
	Bound,
	PlatformEvent,
	OrderService,
	TextDirection,
	Scheduler,
} from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { TabsListStore } from "./tabs-list-store.svelte.js";
import type { TabsStore } from "./tabs-store.svelte.js";

/** A tab's value: any value, `null` for no tab. */
// oxlint-disable-next-line typescript/no-explicit-any -- Boundary: a tab's value is the user's own type, compared by identity.
export type TabsTabValue = any;

/** Where the active tab sits relative to the previously active one. */
export type TabsTabActivationDirection = "left" | "right" | "up" | "down" | "none";

/** The orientation of the tabs. */
export type TabsRootOrientation = Orientation;

/** The active tab's distances from the edges of its list. */
export interface TabsTabPosition {
	/** The distance from the list's left edge. */
	left: number;
	/** The distance from the list's right edge. */
	right: number;
	/** The distance from the list's top edge. */
	top: number;
	/** The distance from the list's bottom edge. */
	bottom: number;
}

/** The active tab's size. */
export interface TabsTabSize {
	/** The tab's width. */
	width: number;
	/** The tab's height. */
	height: number;
}

/** What a tab registers with its list. */
export interface TabsTabMetadata {
	/** Whether the tab is disabled. */
	disabled: boolean;
	/** The tab's id. */
	id: string | undefined;
	/** The tab's value. */
	value: TabsTabValue;
}

/** The state of Tabs.Root, which its `render` snippet, `class` and `style` receive. */
export interface TabsRootState {
	/** The component orientation. */
	orientation: TabsRootOrientation;
	/** The direction used for tab activation. */
	tabActivationDirection: TabsTabActivationDirection;
}

/** The state of Tabs.List: the root's. */
export interface TabsListState extends TabsRootState {}

/** The state of Tabs.Tab. */
export interface TabsTabState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the component is active. */
	active: boolean;
	/** The component orientation. */
	orientation: TabsRootOrientation;
	/** The direction used for tab activation. */
	tabActivationDirection: TabsTabActivationDirection;
}

/** The state of Tabs.Panel. */
export interface TabsPanelState extends TabsRootState {
	/** Whether the component is hidden. */
	hidden: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of Tabs.Indicator. */
export interface TabsIndicatorState extends TabsRootState {
	/** The active tab position. */
	activeTabPosition: TabsTabPosition | null;
	/** The active tab size. */
	activeTabSize: TabsTabSize | null;
}

/** Why the selected tab changed. */
export type TabsRootChangeEventReason =
	| typeof REASONS.none
	| typeof REASONS.disabled
	| typeof REASONS.missing
	| typeof REASONS.initial;
export type TabsRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	TabsRootChangeEventReason | T["reasons"],
	{ activationDirection: TabsTabActivationDirection },
	T
>;

/** Where a tab sits along the list: its left (horizontal) or top (vertical) edge. */
export interface TabPlacement {
	readonly left: number;
	readonly top: number;
}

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
export interface TabsTabsView<T extends PlatformTypes> {
	/** The registered tabs in document order. */
	readonly entries: readonly CollectionEntry<T, TabsTabMetadata>[];
}

/** The value and direction of a committed selection. */
export interface CommittedSelection {
	readonly previousValue: TabsTabValue;
	readonly direction: TabsTabActivationDirection;
}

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
export interface TabsHighlightFacts {
	/** Whether focus is inside the tab list (web: the document's active element is in it). */
	readonly focusWithinList: boolean;
}

/**
 * What the platform measured of the active tab, relative to its list: its offset (left, top),
 * its size, and the list's scrollable extent.
 */
export interface TabsIndicatorMeasurement {
	/** The tab's offset from the list's left edge. */
	readonly left: number;
	/** The tab's offset from the list's top edge. */
	readonly top: number;
	/** The tab's width. */
	readonly width: number;
	/** The tab's height. */
	readonly height: number;
	/** The list's scrollable width. */
	readonly scrollWidth: number;
	/** The list's scrollable height. */
	readonly scrollHeight: number;
}

/** What an indicator is given once, when it is built. */
export interface TabsIndicatorStoreDeps<T extends PlatformTypes> {
	/** The list the indicator is in. */
	readonly list: TabsListStore<T>;
}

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
	readonly highlightSource: () => TabsHighlightFacts;
}
