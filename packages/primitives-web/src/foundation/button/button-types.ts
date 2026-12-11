import type { Props } from "../kernel/index.js";

export interface ButtonOptions {
	/** Whether the button should ignore user interaction. */
	readonly disabled: boolean;
	/** Whether the element is a native `<button>`. */
	readonly native: boolean;
	/** Whether the button stays focusable while disabled. */
	readonly focusableWhenDisabled?: boolean | undefined;
	/**
	 * Whether the button is an item of a composite widget (a menu item): Space presses it on
	 * keydown, and the widget's roving focus owns its tab index.
	 * @default whether a composite widget is around the button
	 */
	readonly composite?: boolean | undefined;
	/** The tab index of a focusable element that isn't a native button. */
	readonly tabIndex?: number | undefined;
}

/** What `useButton` returns. */
export interface Button {
	/**
	 * For `Part`'s `after`: button semantics that wrap the handlers merged before them, with the
	 * button's attachment inside.
	 */
	readonly after: (merged: Props) => Props;
}

/** An event whose `currentTarget` is the element the handler is on, as Svelte types its handlers. */
export type OnElement<E extends Event> = E & { currentTarget: EventTarget & Element };
