<!--
	@component
	Provides keyboard-aware focus and scroll handling for bottom-sheet drawers with form fields.
	Place it inside Drawer.Root, around the Drawer.Viewport. Doesn't render its own HTML element.
-->
<script module lang="ts">
	/** How far (px) a touch on an input may move and still count as a tap. */
	const INPUT_TAP_MOVE_THRESHOLD = 10;
</script>

<script lang="ts">
	import {
		activeElement,
		contains,
		getTarget,
		ownerDocument,
		ownerWindow,
		userAgent,
	} from "../../foundation/kernel/index.js";
	import {
		DrawerRootContext,
		type DrawerVirtualKeyboard,
		DrawerVirtualKeyboardContext,
	} from "./drawer-context.js";
	import { connectKeyboardAlignment, type KeyboardSession } from "./drawer-keyboard-alignment.js";
	import {
		dispatchKeyboardClick,
		focusKeyboardInputWithoutPageScroll,
		KEYBOARD_TAP_BLOCKED,
		resolveKeyboardTouchTarget,
		resolveKeyboardTouchTargetFromPoint,
	} from "./drawer-keyboard-input.js";
	import type { DrawerVirtualKeyboardProviderProps } from "./drawer-types.js";

	// 1. Props
	let { children }: DrawerVirtualKeyboardProviderProps = $props();

	// 2. Store and context
	const drawer = DrawerRootContext.get("Drawer.VirtualKeyboardProvider");
	const dialog = drawer.dialog;
	const nestedDrawerOpen = $derived(dialog.nestedOpenDialogCount > 0);
	const root = $derived(drawer.viewportElement as HTMLElement | null);

	// 4. Own wiring
	// Local bookkeeping: the tap in progress and the focus state the alignment shares.
	const session: KeyboardSession = {
		focusedTarget: null,
		programmaticFocus: false,
		getKeyboardViewport: null,
	};
	let touchStart: { x: number; y: number } | null = null;
	let moved = false;

	const resetTouch = () => {
		moved = false;
		touchStart = null;
	};

	// Keeps the focused field above the software keyboard while the drawer is open in a Viewport.
	$effect(() => {
		const element = root;
		if (!dialog.popup.mounted || !dialog.popup.open || !element) {
			return;
		}
		const modal = dialog.modal;
		const nested = nestedDrawerOpen;
		return connectKeyboardAlignment(element, session, { modal, nestedDrawerOpen: nested });
	});

	// The touch handlers Drawer.Viewport forwards its touches to: a tapped field is focused inside
	// the tap itself, without the page scrolling, so iOS opens the keyboard.
	const virtualKeyboard: DrawerVirtualKeyboard = {
		onTouchStart(event) {
			const touch = event.touches[0];
			moved = false;
			touchStart = touch ? { x: touch.clientX, y: touch.clientY } : null;
		},
		onTouchMove(event) {
			const touch = event.touches[0];
			if (!touch || !touchStart || moved) {
				return;
			}
			// Past the threshold the gesture is a scroll or a swipe, not a tap to focus.
			if (
				Math.abs(touch.clientX - touchStart.x) > INPUT_TAP_MOVE_THRESHOLD ||
				Math.abs(touch.clientY - touchStart.y) > INPUT_TAP_MOVE_THRESHOLD
			) {
				moved = true;
			}
		},
		onTouchEnd(event) {
			const element = root;
			if (
				!dialog.popup.open ||
				!dialog.popup.mounted ||
				nestedDrawerOpen ||
				!element ||
				!touchStart ||
				moved
			) {
				resetTouch();
				return;
			}
			const touch = event.changedTouches[0] ?? event.touches[0];
			const pointTarget = touch
				? resolveKeyboardTouchTargetFromPoint(element.getRootNode(), touch.clientX, touch.clientY)
				: null;
			if (pointTarget === KEYBOARD_TAP_BLOCKED) {
				resetTouch();
				return;
			}
			const target = touch && (pointTarget ?? resolveKeyboardTouchTarget(getTarget(event)));
			if (
				!target ||
				!contains(element, target.focusTarget) ||
				!contains(element, target.clickTarget)
			) {
				resetTouch();
				return;
			}
			const { focusTarget, clickTarget } = target;
			const win = ownerWindow(focusTarget);
			// Pinch-zoomed: native focus and caret placement.
			if (win.visualViewport && win.visualViewport.scale !== 1) {
				resetTouch();
				return;
			}
			// Already focused with the keyboard up: the native tap moves the caret. Android shows a
			// dismissed keyboard again on a native tap, so the tap stays native there.
			if (
				activeElement(ownerDocument(focusTarget)) === focusTarget &&
				(userAgent.os.android || !win.visualViewport || session.getKeyboardViewport?.() != null)
			) {
				resetTouch();
				return;
			}
			// iOS opens the keyboard only for a focus inside the touch gesture.
			event.preventDefault();
			session.programmaticFocus = true;
			try {
				focusKeyboardInputWithoutPageScroll(focusTarget);
			} finally {
				session.programmaticFocus = false;
			}
			// The prevented touchend sends no click: send one at the tap's point.
			dispatchKeyboardClick(clickTarget, touch);
			// A refocus of the focused field brings back a keyboard iOS dismissed natively, and
			// reapplies the `preventScroll` a label's activation drops.
			if (activeElement(ownerDocument(focusTarget)) === focusTarget) {
				focusTarget.focus({ preventScroll: true });
			}
			resetTouch();
		},
		onTouchCancel: resetTouch,
	};
	DrawerVirtualKeyboardContext.set(virtualKeyboard);
</script>

{@render children?.()}
