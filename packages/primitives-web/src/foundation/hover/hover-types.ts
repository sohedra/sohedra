import type {
	PopupHoverProps,
	TriggerHoverProps,
	HoverPopupView,
} from "@sohedra/primitives-core/foundation/hover";
import type { PhysicalSide } from "@sohedra/primitives-core/foundation/position";

import type { Props, WebTypes } from "../kernel/index.js";

/** A trigger's hover options, as a plain object the part builds from its props and store. */
export interface HoverTriggerOptions extends TriggerHoverProps<WebTypes> {
	/** The popup the trigger reads now: a handle's store changes when a Root attaches. */
	readonly popup: HoverPopupView<WebTypes>;
	/** Whether this trigger is the popup's active one. */
	readonly isActiveTrigger: boolean;
	/** The trigger element. */
	readonly triggerElement: Element | null;
	/**
	 * The side of the trigger the popup sits on, for the safe polygon, when no Positioner places
	 * it (a navigation menu's inline Viewport). Absent, the Positioner's side.
	 */
	readonly safePolygonSide?: ((trigger: Element) => PhysicalSide | undefined) | undefined;
	/** The element the popup's pointer block lets through: the Positioner's when absent. */
	readonly floatingElement?: Element | null | undefined;
	/**
	 * Whether the pointer's first move over the trigger counts as entering it: a pointer already
	 * over the trigger as the popup around it opens.
	 */
	readonly enterOnMove?: boolean | undefined;
	/**
	 * Whether the pointer leaving the trigger's subtree through `mouseout` drops a pending open: a
	 * fast sweep can lose the `mouseleave`. Only for a trigger that alone opens its popup on hover.
	 */
	readonly cancelOnMouseOut?: boolean | undefined;
}

/** The Popup's hover options, as a plain object the part builds from its props and store. */
export interface HoverPopupOptions extends PopupHoverProps {
	/** The element the pointer enters and leaves as the popup: the Positioner's when absent. */
	readonly floatingElement?: Element | null | undefined;
	/** Where a pointer block applies (a navigation menu's list): the page when absent. */
	readonly pointerBlockScope?: HTMLElement | null | undefined;
}

export interface HoverTrigger {
	/** Spread on the trigger's element. */
	readonly props: Props;
}

/** What the pointer block reads of a popup: its hover state, open state and how it opened. */
export type PointerBlockView = Pick<
	HoverPopupView<WebTypes>,
	"hover" | "open" | "openEventType" | "anchorElement"
>;
