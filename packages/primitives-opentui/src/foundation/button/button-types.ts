import type { KeyEvent, MouseEvent } from "@opentui/core";

import type { Props } from "../kernel/index.js";

/** What presses a part: a click with the main button, or Enter or Space. */
export type PressEvent = KeyEvent | MouseEvent;

/**
 * A pressable part's options: its box's, and what hears the press. Whether it takes focus follows
 * from whether it is disabled.
 */
export type PressableAttributes<Attributes> = Omit<Attributes, "focusable"> & {
	/** Called when the part is pressed, by the mouse or by Enter or Space. Not while it is disabled. */
	onPress?: ((event: PressEvent) => void) | undefined;
};

export interface ButtonOptions {
	/** Whether the button should ignore user interaction. */
	readonly disabled: boolean;
	/** Whether the button stays focusable while disabled. */
	readonly focusableWhenDisabled?: boolean | undefined;
	/**
	 * Whether the button is an item of a composite widget, which changes the keys that press it.
	 * @default whether a composite widget is around the button
	 */
	readonly composite?: boolean | undefined;
	/**
	 * Whether the button is an item of a list. As on the web, a key whose default is prevented doesn't press
	 * one.
	 */
	readonly item?: boolean | undefined;
	/**
	 * A mouse button went down on the button; returns whether a press starts.
	 * @default whether it is the main button
	 */
	readonly onPressStart?: ((button: number) => boolean) | undefined;
	/** The press ended, on the button or by leaving it. */
	readonly onPressEnd?: (() => void) | undefined;
}

/** What `useButton` returns. */
export interface Button {
	/** The button's semantics over the props merged so far: the last of a part's `after`. */
	readonly after: (merged: Props) => Props;
}

/** The handlers `useButton` reads of the merged props. */
export interface PressHandlers {
	/** The press: the user's handler, then the part's. */
	readonly onPress?: ((event: PressEvent) => void) | undefined;
	/** The key handlers merged so far. */
	readonly onKeyDown?: ((key: KeyEvent) => void) | undefined;
	/** The mouse handlers merged so far. */
	readonly onMouseDown?: ((event: MouseEvent) => void) | undefined;
	/** As above, for a mouse button that goes up. */
	readonly onMouseUp?: ((event: MouseEvent) => void) | undefined;
	/** As above, for the mouse leaving the box. */
	readonly onMouseOut?: ((event: MouseEvent) => void) | undefined;
}
