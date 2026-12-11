import type {
	ChangeEventDetails,
	PlatformTypes,
	REASONS,
	Bound,
	Scheduler,
} from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { CollapsibleStore } from "./collapsible-store.svelte.js";

/** The state of Collapsible.Root, which its `render` snippet, `class` and `style` receive. */
export interface CollapsibleRootState {
	/** Whether the collapsible panel is currently open. */
	open: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** Collapsible.Trigger's state: the same as the root's. */
export interface CollapsibleTriggerState extends CollapsibleRootState {}

/** Collapsible.Panel's state: the root's, with the panel's own transition status. */
export interface CollapsiblePanelState extends CollapsibleRootState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** Why the collapsible opened or closed. */
export type CollapsibleRootChangeEventReason = typeof REASONS.triggerPress | typeof REASONS.none;
export type CollapsibleRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	CollapsibleRootChangeEventReason | T["reasons"],
	{},
	T
>;

/** A panel's size, `undefined` on an axis that is `auto` (or, measured, not known). */
export interface PanelDimensions {
	readonly height: number | undefined;
	readonly width: number | undefined;
}

/**
 * One motion of a panel: an open or a close that may be animating now. The platform waits for it
 * to end and hands it back to `motionSettled`; only its identity counts.
 */
export interface PanelMotion {
	readonly status: TransitionStatus;
	readonly size: PanelDimensions;
}

/** Where a panel's size stands for the current open or close. */
export interface PanelSizePhase {
	/** The `open` this phase belongs to. */
	readonly open: boolean;
	/** The size the size variables show. */
	readonly size: PanelDimensions;
	/** Whether the open or close waits for a size before it can animate. */
	readonly waiting: boolean;
	/** The status the panel shows instead of the root's, while it holds an open or a close back. */
	readonly shows: TransitionStatus | null;
	/** Whether the presence completes as this phase begins: a close of an open never shown. */
	readonly finishes: boolean;
}

/** The Collapsible.Root props the store reads. */
export interface CollapsibleStoreProps<T extends PlatformTypes> {
	/** Whether the panel is initially open. */
	readonly defaultOpen: boolean | undefined;
	/** Called with a proposed open state, before it is written. */
	readonly onOpenChange:
		| ((open: boolean, details: CollapsibleRootChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the collapsible ignores user interaction. */
	readonly disabled: boolean | undefined;
}

/** What a collapsible is given once, when it is built. */
export interface CollapsibleStoreDeps {
	/** The `open` binding. */
	readonly open: Bound<boolean | undefined>;
	/** The panel's generated id, used until a panel registers another. */
	readonly defaultPanelId: string;
	/** The platform's frames, which time the presence. */
	readonly scheduler: Scheduler;
}

/** The panel props the store reads (Collapsible.Panel's, Accordion.Panel's). */
export interface CollapsiblePanelStoreProps {
	/** Whether the panel stays in the document while closed. */
	readonly keepMounted: boolean | undefined;
	/** Whether the closed panel stays in the document for find-in-page, `hidden="until-found"`. */
	readonly hiddenUntilFound: boolean | undefined;
	/** The `id` prop: the panel's id, the generated one when unset or empty. */
	readonly id: string | null | undefined;
	/** The `keepMounted` the panel uses when it sets none (an accordion's root sets it for all). */
	readonly defaultKeepMounted?: boolean | undefined;
	/** The `hiddenUntilFound` the panel uses when it sets none. */
	readonly defaultHiddenUntilFound?: boolean | undefined;
}

/** What a panel is given once, when it is built. */
export interface CollapsiblePanelStoreDeps<T extends PlatformTypes> {
	/** The collapsible the panel belongs to. */
	readonly root: CollapsibleStore<T>;
	/** The platform's clock and frames, which time the wait for a size. */
	readonly scheduler: Scheduler;
	/**
	 * Whether the platform measures the panel in the update it is asked to. `true` by default. A
	 * platform whose measurements answer later passes `false`: the store then keeps the last size
	 * for the next open or close, and makes a phase with nothing kept wait for a size.
	 */
	readonly measuresAtOnce?: boolean | undefined;
	/**
	 * The development warning when `hiddenUntilFound` overrides the panel's own
	 * `keepMounted={false}`, naming the part. Collapsible.Panel's when not given.
	 */
	readonly keepMountedWarning?: string | undefined;
}

/** What a collapsible's trigger wiring reads of its trigger (Collapsible.Trigger, Accordion.Trigger). */
export interface CollapsibleTriggerView<T extends PlatformTypes = PlatformTypes> {
	/** The collapsible the trigger opens and closes. */
	readonly collapsible: CollapsibleStore<T>;
	/** Whether the trigger ignores presses. */
	readonly disabled: boolean;
	/** A press on the trigger: proposes the opposite open state, refused while disabled. */
	readonly toggle: (details: CollapsibleRootChangeEventDetails<T>) => boolean;
}

/** The Collapsible.Trigger props the store reads. */
export interface CollapsibleTriggerStoreProps {
	/** The `disabled` prop: disables the trigger on its own, beside its collapsible's. */
	readonly disabled: boolean | null | undefined;
}

/** What a trigger is given once, when it is built. */
export interface CollapsibleTriggerStoreDeps<T extends PlatformTypes> {
	/** The collapsible the trigger opens and closes. */
	readonly collapsible: CollapsibleStore<T>;
}
