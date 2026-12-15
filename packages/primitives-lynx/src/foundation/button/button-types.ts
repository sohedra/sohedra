import type { LynxKeyEvent, LynxTouchEvent } from "@sohedra/lynx/elements";

/** How a press reached the button. */
export interface ButtonPressDetails {
	/** Whether Enter or Space pressed it, rather than a tap or a click. */
	readonly keyboard: boolean;
}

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
	/** Presses the button: the part's intent, which decides whether the press counts. */
	readonly onPress: (event: LynxTouchEvent | LynxKeyEvent, details: ButtonPressDetails) => void;
}

/** The props `useButton` puts on the part's element. */
export interface ButtonProps {
	/** Whether the element takes keyboard focus, on a desktop. */
	readonly focusable: boolean;
	/** Presses the button on a tap or a click. */
	readonly ontap: (event: LynxTouchEvent) => void;
	/** Presses the button on Enter or Space. */
	readonly onkeydown: (event: LynxKeyEvent) => void;
}

/** What `useButton` returns. */
export interface Button {
	/** The button's props, for its element. */
	readonly props: ButtonProps;
}
