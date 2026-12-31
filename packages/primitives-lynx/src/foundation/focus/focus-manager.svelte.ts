import {
	PopupFocus,
	type PopupFocusFacts,
	type PopupFocusView,
} from "@sohedra/primitives-core/foundation/focus";
import { watch } from "@sohedra/primitives-core/foundation/kernel";
import { page, type LynxElement } from "@sohedra/svelte-lynx";
import { on } from "svelte/events";

import {
	askFocus,
	focusMoveCount,
	isPhone,
	isShown,
	lynxPlatform,
	type LynxTypes,
	TAP_WITHIN,
} from "../kernel/index.js";
import { firstTabStop } from "./focus-tab-stops.js";
import type { FocusManagerOptions } from "./focus-types.js";

/** How long a phone's screen reader needs after a popup came or went: 25 ms is too soon. */
const SETTLES_AFTER = 100;

/** Whether `value` is an element: a focus prop also takes `true`, `false` and `null`. */
function isElement(value: unknown): value is LynxElement {
	return typeof value === "object" && value !== null && "invoke" in value;
}

/**
 * The first thing in `container` a phone's screen reader can take: Android's takes no focus on a view
 * that only holds others, as a popup's does. A text field isn't it, whose keyboard would open.
 */
const firstText = (container: LynxElement) => container.querySelector("text");

/**
 * A popup's focus: it goes in once the popup is shown, and back once it is gone. On a phone that is the
 * screen reader's, and a text field's keyboard. Call it while the Popup part starts.
 */
export function useFocusManager(
	popup: PopupFocusView<LynxTypes>,
	options: () => FocusManagerOptions,
): void {
	const { scheduler, tree, events, focus } = lynxPlatform;
	/** The focus to return once the popup is gone: until then a modal one keeps it. */
	let pending: (() => void) | null = null;
	function returnSoon() {
		if (pending) {
			scheduler.timeout(pending, SETTLES_AFTER);
		}
		pending = null;
	}

	/** `focusMoveCount()` as the tap on its way began, which may move the focus and then close the popup. */
	let movesAtTap: number | null = null;
	// While open, each tap is seen before anything answers it.
	$effect(() => {
		if (!popup.open) return;
		return on(
			page,
			"tap",
			() => {
				movesAtTap = focusMoveCount();
				scheduler.timeout(() => (movesAtTap = null), 0);
			},
			{ capture: true },
		);
	});

	/** Closes the popup that the focus has left. */
	let closeLeft: (() => void) | null = null;
	let isMouseDown = false;
	function answerLeft() {
		closeLeft?.();
		closeLeft = null;
	}
	// A click moves the focus as it begins, and is a tap once it ends: that is asked first, as on the web.
	$effect(() => {
		if (!popup.open || isPhone()) return;
		const offPress = on(page, "mousedown", () => (isMouseDown = true), { capture: true });
		const offRelease = on(
			page,
			"mouseup",
			() => {
				isMouseDown = false;
				scheduler.timeout(answerLeft, TAP_WITHIN);
			},
			{ capture: true },
		);
		return () => {
			offPress();
			offRelease();
			isMouseDown = false;
			closeLeft = null;
		};
	});

	const facts: PopupFocusFacts<LynxTypes> = {
		firstStop(container) {
			if (isPhone()) return firstText(container);
			return options().startsAtControl ? firstTabStop(container) : null;
		},
		elementOf: (value) => (isElement(value) ? value : null),
		isAttached: isShown,
		inputOf({ event }) {
			// Boundary: only a key has a `key`; a change from code has no event.
			if (typeof event === "object" && event !== null && "key" in event) return "keyboard";
			return isPhone() ? "touch" : "mouse";
		},
		whenShown: (run) => scheduler.timeout(run, SETTLES_AFTER),
		whenLeft(run) {
			closeLeft = run;
			scheduler.timeout(() => {
				if (!isMouseDown) {
					answerLeft();
				}
			}, 0);
		},
		whenHidden(run) {
			const moves = movesAtTap ?? focusMoveCount();
			pending = () => {
				// A form that this tap or a later one submitted has put the focus on its refused field.
				if (focusMoveCount() === moves) {
					run();
				}
			};
		},
	};
	const manager = new PopupFocus<LynxTypes>(options, {
		popup,
		platform: {
			tree,
			events,
			focus: {
				record: focus.record,
				focus(target) {
					if (!isPhone() || target !== popup.popupElement) {
						askFocus(target);
					} else {
						void firstText(target).then((text) => askFocus(text ?? target));
					}
				},
			},
		},
		facts,
	});
	manager.connect();

	// A popup that is gone gives the focus back.
	watch(
		() => popup.mounted,
		(mounted) => {
			if (!mounted) {
				returnSoon();
			}
		},
	);
	// The Popup part goes with its popup, unless that is kept mounted.
	$effect(() => returnSoon);
}
