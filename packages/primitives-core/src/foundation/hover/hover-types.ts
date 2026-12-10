// The platform's event for a hover change, a popup kind's hover row, and what hover reads of a
// popup beyond every interaction's base.

import type { ClaimedValue, PlatformEvent, PlatformTypes, REASONS } from "../kernel/index.js";
import type { PopupBaseView } from "../popup-base/index.js";
import type { PositionerStore } from "../position/index.js";
import type { HoverInteraction } from "./hover-interaction.js";

/** The platform's event for a hover change (web: a `MouseEvent`). */
export type HoverEvent<T extends PlatformTypes> = PlatformEvent<T, typeof REASONS.triggerHover>;

/** How hovering a trigger opens a popup kind: its row of the behaviour table. */
export interface HoverBehavior {
	/** Whether only mouse-like pointers open it. */
	readonly mouseOnly: boolean;
	/**
	 * What the open delay waits for: the pointer resting on the trigger, or entering it.
	 * `getHoverTiming` turns it into a trigger's hover options.
	 */
	readonly delay: "rest" | "enter";
	/**
	 * Whether a hover change waits for the platform's next update instead of applying at once (a
	 * menu's): a listener after the trigger's sees the popup unchanged.
	 */
	readonly batched?: true | undefined;
}

/** A popup as hover sees it. */
export interface HoverPopupView<T extends PlatformTypes = PlatformTypes> extends PopupBaseView<T> {
	/** The kind's hover row; absent for a popup hover never opens. */
	readonly behavior: { readonly hover?: HoverBehavior | undefined };
	/**
	 * The popup's hover state: its timers, its pointer and the active safe polygon; `null` for a
	 * kind hover never opens.
	 */
	readonly hover: HoverInteraction<T> | null;
	/** The mounted Positioner's measured state (for the safe polygon's side). */
	readonly positionerClaim: ClaimedValue<PositionerStore<T>>;
	/** Whether a hovered popup stays open now. */
	readonly hoverPopupEnabled: boolean;
	/** How long a hover close waits once the pointer leaves the popup. */
	readonly closeDelay: number;
	/** Whether a trigger with these options opens the popup on hover now. */
	triggerHoverEnabled(openOnHover: boolean, disabled: boolean): boolean;
}
