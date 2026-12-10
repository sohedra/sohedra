// What a popup's focus reads of a popup beyond every interaction's base: its trigger guards, how it
// was opened, and whether a press is inside its tree.

import type { InteractionType, PlatformTypes } from "../kernel/index.js";
import type { PopupBaseView } from "../popup-base/index.js";
import type { TriggerFocusGuards } from "./focus-trigger-guards.js";

/** A popup as its focus sees it. */
export interface FocusPopupView<T extends PlatformTypes = PlatformTypes> extends PopupBaseView<T> {
	/**
	 * The guards that carry Tab between the active trigger and the portalled popup, for a kind
	 * whose trigger renders them.
	 */
	readonly guards?: TriggerFocusGuards<T> | undefined;
	/** Whether a press is inside the popup's tree, which focus moving out of it doesn't close. */
	readonly dismiss: {
		readonly insideTree: boolean;
		enterInside(): void;
		leaveInside(): void;
		/** Whether focus moving to `target` stays in the popup's tree, which keeps it open. */
		focusStaysInTree(target: T["element"] | null): boolean;
	};
	/** The active trigger element, while the popup is mounted. */
	readonly activeTriggerElement: T["element"] | null;
	/** Records how the popup is being opened, before the open change. */
	setOpenMethod(method: InteractionType | null): void;
}
