import type { LynxEvent, LynxKeyEvent, LynxTouchEvent } from "@sohedra/svelte-lynx";

import type { Props } from "../kernel/index.js";

/** What presses a part: a tap, or Enter or Space from a keyboard, on a desktop. */
export type PressEvent = LynxTouchEvent | LynxKeyEvent;

/** A pressable part's attributes: its `ontap` also hears the key that pressed it. */
export type PressableAttributes<Attributes> = Omit<Attributes, "ontap"> & {
	/** Called when the part is pressed, by a tap or by Enter or Space. Not while it is disabled. */
	ontap?: ((event: PressEvent) => unknown) | null | undefined;
};

export interface ButtonOptions {
	/** Whether the button should ignore user interaction. */
	readonly disabled: boolean;
	/** Whether the button stays focusable while disabled. */
	readonly focusableWhenDisabled?: boolean | undefined;
	/** Whether it is on, as a checked switch or the active tab is: a screen reader says so. */
	readonly selected?: boolean | undefined;
	/**
	 * Whether the button is an item of a composite widget, which changes the keys that press it.
	 * @default whether a composite widget is around the button
	 */
	readonly composite?: boolean | undefined;
}

/** What `useButton` returns. */
export interface Button {
	/** The button's semantics over the props merged so far: the last of a part's `after`. */
	readonly after: (merged: Props) => Props;
}

/** The handlers `useButton` reads of the merged props. */
export interface PressHandlers {
	/** The press: the user's handler, then the part's. */
	readonly ontap?: ((event: PressEvent) => unknown) | undefined;
	/** The key handlers merged so far. */
	readonly onkeydown?: ((event: LynxKeyEvent) => unknown) | undefined;
	/** The focus handlers merged so far. */
	readonly onfocus?: ((event: LynxEvent) => unknown) | undefined;
	/** The blur handlers merged so far. */
	readonly onblur?: ((event: LynxEvent) => unknown) | undefined;
}
