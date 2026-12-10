import type {
	ChangeEventDetails,
	Orientation,
	PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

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
