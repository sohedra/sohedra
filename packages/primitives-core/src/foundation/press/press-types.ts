import type { Scheduler, PointerType } from "../kernel/index.js";

/** The listeners a press-and-hold needs from the platform while a hold runs. */
export interface PressAndHoldListeners<E> {
	/**
	 * Calls `release` once when the press ends anywhere (web: the window's `pointerup`). Returns the
	 * function that stops listening.
	 */
	readonly listenForRelease: (release: (event: E) => void) => () => void;
	/** Blocks the context menu a long press opens, until the returned function runs. */
	readonly blockContextMenu: () => () => void;
}

/** What a press-and-hold is given once, when it is built. */
export interface PressAndHoldDeps<E> {
	/** The platform's scheduler, which times the steps. */
	readonly scheduler: Scheduler;
	/** The platform's listeners while a hold runs. */
	readonly listeners: PressAndHoldListeners<E>;
	/** Performs one step; returns `false` to stop the hold (a boundary was reached). */
	readonly tick: (event: E | undefined) => boolean;
	/** Called when the press ends, on every release after a hold started. */
	readonly onStop?: ((event: E) => void) | undefined;
	/** Milliseconds between steps once repeating. @default 60 */
	readonly tickDelay?: number | undefined;
	/** Milliseconds from the first step to the repeating ones. @default 400 */
	readonly startDelay?: number | undefined;
	/** How far (px) a touch may move before it counts as a scroll and cancels. @default 8 */
	readonly scrollDistance?: number | undefined;
}

/** A pointer press, as the platform reports it. */
export interface PointerPress {
	readonly pointerType: PointerType;
	readonly x: number;
	readonly y: number;
}

/** A key that presses a button, whatever the platform calls it: Enter or Space. */
export type PressKey = "enter" | "space";

/**
 * When a key arrives: its `down` or its `up`, or `whole` for a key a platform reports once, with
 * no release (a terminal's).
 */
export type KeyPhase = "down" | "up" | "whole";

/** What a key press depends on in the element it lands on. */
export interface PressTarget {
	/** Whether the element presses itself on its keys (a native button). */
	readonly native: boolean;
	/** Whether the element is an item of a composite widget (a menu item, a tab). */
	readonly composite: boolean;
}
