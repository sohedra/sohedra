import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type {
	ToastProviderStore,
	ToastRootStore,
	ViewportActivity,
} from "@sohedra/primitives-core/toast";
import { type LynxKeyEvent, page } from "@sohedra/svelte-lynx";
import { on } from "svelte/events";

import {
	isKeyTaken,
	isPhone,
	lynxPlatform,
	type LynxTypes,
	onMouseMove,
	type Props,
	takeKey,
	useFocusRecord,
} from "../../foundation/kernel/index.js";

/**
 * What a desktop does with the toasts, as a phone has no mouse and sends no key: the mouse on them expands
 * the stack and pauses its timers, as focus in it does, and F6 takes the focus to them and back. Returns the
 * viewport's props. Call it while the viewport starts.
 */
export function useDesktopViewport(
	provider: ToastProviderStore<LynxTypes>,
	activity: ViewportActivity<LynxTypes>,
): Props {
	if (isPhone()) return {};
	const { record } = lynxPlatform.focus;

	function onkeydown(event: LynxKeyEvent) {
		if (event.key !== "F6" || isKeyTaken(event)) return;
		takeKey(event);
		const focused = record.element;
		if (!record.within(provider.viewport)) {
			provider.setPrevFocusElement(focused);
			// Right to the first toast: Lynx has no Tab to go on with from the viewport.
			activity.focusGuardEntered(true);
		} else if (!activity.returnKeyPressed()) {
			void focused?.invoke("setFocus", { focus: false });
		}
	}
	$effect(() => {
		if (provider.isEmpty) return;
		const offs = [
			on(page, "keydown", onkeydown),
			on(page, "mouseup", activity.touchEnded, { capture: true }),
		];
		return () => {
			for (const off of offs) {
				off();
			}
		};
	});
	watch(
		() => record.within(provider.viewport),
		(isInside) => {
			if (isInside) {
				activity.focusEntered(true);
			} else {
				activity.focusLeft(false);
			}
		},
		{ lazy: true },
	);

	return {
		...onMouseMove(activity.pointerEntered),
		onmouseleave: activity.pointerLeft,
		// A press holds the stack open as a finger does, wherever the mouse drags the toast.
		onmousedown: () => activity.pointerPressed(true),
	};
}

/** For the toast's own element: on a desktop it takes the focus, and Escape closes it then. */
export function useDesktopToast(root: ToastRootStore<LynxTypes>): Props {
	if (isPhone()) return {};
	const { props } = useFocusRecord();
	return {
		focusable: true,
		...props,
		// From what is in it too. A popup open beside the toasts leaves that Escape to it.
		onkeydown(event: LynxKeyEvent) {
			if (event.key !== "Escape" || isKeyTaken(event)) return;
			takeKey(event);
			root.escape(true);
		},
	};
}
