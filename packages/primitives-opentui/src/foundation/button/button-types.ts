import type { KeyEvent, MouseEvent } from "@opentui/core";

/** How a press reached the button. */
export interface ButtonPressDetails {
	/** Whether Enter or Space pressed it, rather than the mouse. */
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
	readonly onPress: (event: KeyEvent | MouseEvent, details: ButtonPressDetails) => void;
	/**
	 * A mouse button went down on the button; returns whether a press starts.
	 * @default whether it is the main button
	 */
	readonly onPressStart?: ((button: number) => boolean) | undefined;
	/** The press ended, on the button or by leaving it. */
	readonly onPressEnd?: (() => void) | undefined;
}

/** The props `useButton` puts on the part's box. */
export interface ButtonProps {
	/** Whether the box takes focus. */
	readonly focusable: boolean;
	/** Presses the button on Enter or Space. */
	readonly onKeyDown: (key: KeyEvent) => void;
	/** Starts a mouse press. */
	readonly onMouseDown: (event: MouseEvent) => void;
	/** Ends a mouse press, which presses the button if it began here. */
	readonly onMouseUp: (event: MouseEvent) => void;
	/** Ends a mouse press without pressing the button. */
	readonly onMouseOut: () => void;
}

/** What `useButton` returns. */
export interface Button {
	/** The button's props, for its box. */
	readonly props: ButtonProps;
}
