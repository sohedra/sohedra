<!--
	@component
	A positioning container for the drawer popup that can be made scrollable. Renders a `<div>`
	element.
-->
<script lang="ts">
	import { getBaseSwipeThreshold } from "@sohedra/primitives-core/drawer";
	import { isAtSwipeStartEdge } from "@sohedra/primitives-core/foundation/gesture";
	import { watch } from "@sohedra/primitives-core/foundation/kernel";

	import { getElementAtPoint, getScrollMetrics } from "../../foundation/gesture/index.js";
	import {
		contains,
		getTarget,
		isElement,
		webScheduler,
		attachRef,
		Part,
	} from "../../foundation/kernel/index.js";
	import { DialogPortalContext } from "../dialog/dialog-context.js";
	import { DrawerPopupCssVariables, drawerViewportStateMapping } from "./drawer-attributes.js";
	import {
		DrawerProviderContext,
		DrawerRootContext,
		DrawerViewportContext,
		DrawerVirtualKeyboardContext,
	} from "./drawer-context.js";
	import { useDrawerSwipe } from "./drawer-swipe.js";
	import type { DrawerViewportProps } from "./drawer-types.js";
	import { DrawerViewportFeedback } from "./drawer-viewport-feedback.js";
	import { createViewportRelease, popupSizeAlong } from "./drawer-viewport-release.js";
	import { connectViewportTouchMove } from "./drawer-viewport-touch-move.js";
	import {
		clearSelectionInside,
		type DrawerTouchTrack,
		isPointerSwipeIgnored,
		isTouchOnRangeInput,
		isTouchSwipeIgnored,
		shouldIgnoreSwipeForTextSelection,
		startTouchState,
	} from "./drawer-viewport-touch.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerViewportProps = $props();

	// 2. Store and context
	const portal = DialogPortalContext.get("Drawer.Viewport");
	const drawer = DrawerRootContext.get("Drawer.Viewport");
	const dialog = drawer.dialog;
	const provider = DrawerProviderContext.getOr(null);
	const virtualKeyboard = DrawerVirtualKeyboardContext.getOr(null);
	DrawerViewportContext.set(true);

	const nestedDrawerOpen = $derived(dialog.nestedOpenDrawerCount > 0);
	const axis = $derived(drawer.vertical ? ("vertical" as const) : ("horizontal" as const));
	const crossAxis = $derived(drawer.vertical ? ("horizontal" as const) : ("vertical" as const));
	const popup = () => dialog.popup.popupElement as HTMLElement | null;

	// What the swipe shows outside the popup's own drag, and its release.
	const feedback = new DrawerViewportFeedback(drawer, provider);
	// Local bookkeeping: the swipe's state as its callbacks see it, and the current touch.
	let swiping = false;
	let lastPointerType = "";
	let ignoreNextTouchStartFromPen = false;
	let ignoreTouchSwipe = false;
	let touch: DrawerTouchTrack | null = null;

	const release = createViewportRelease(drawer, feedback, () => swipe.reset());

	// 3. Shared behaviours
	// The swipe to dismiss (pointer and touch, with snap points and nested drawers).
	const swipe = useDrawerSwipe(drawer.swipe, {
		get enabled() {
			return dialog.popup.mounted && !nestedDrawerOpen;
		},
		get directions() {
			return drawer.swipeDirections;
		},
		get element() {
			return popup();
		},
		ignoreSelectorWhenTouch: false,
		ignoreScrollableAncestors: true,
		// Its document listener arbitrates the touch moves it feeds (`decideTouchMove`).
		arbitrateTouches: false,
		movementCssVars: {
			x: DrawerPopupCssVariables.swipeMovementX,
			y: DrawerPopupCssVariables.swipeMovementY,
		},
		swipeThreshold: (element, direction) =>
			getBaseSwipeThreshold(popupSizeAlong(element, direction)),
		onSwipeStart(event) {
			if ("touches" in event || event.pointerType === "touch") {
				return;
			}
			clearSelectionInside(popup());
		},
		onSwipingChange(next) {
			swiping = next;
			feedback.setBackdropSwiping(next);
			if (!next && !drawer.stack.nested) {
				feedback.finishNestedSwipe();
			}
		},
		canStart(position, nativeEvent) {
			const element = popup();
			if (!element) {
				return false;
			}
			const touchLike = "touches" in nativeEvent || nativeEvent.pointerType === "touch";
			const touchState = touchLike ? touch : null;
			const atPoint = getElementAtPoint(element.getRootNode(), position.x, position.y);
			// Activation can wait until a touch that started inside has left the popup.
			if (!touchState?.startedInPopup && !contains(element, atPoint)) {
				return false;
			}
			if (touchLike && shouldIgnoreSwipeForTextSelection(element.ownerDocument, element)) {
				return false;
			}
			// Over a cross-axis gesture target, wait until the drawer's axis wins the gesture.
			return !(
				touchState?.hasCrossAxisGestureTarget &&
				!touchState.drawerAxisAttributed &&
				touchState.allowSwipe !== true
			);
		},
		onProgress(progress, details) {
			feedback.onSwipeProgress(progress, details, swiping);
		},
		onRelease: release.onRelease,
		onDismiss: release.onDismiss,
	});

	// 4. Own wiring
	// While closing, the viewport lets pointer input through to the page.
	const style = $derived(dialog.popup.open ? undefined : "pointer-events: none");

	function pointerEnd(event: PointerEvent): boolean {
		lastPointerType = "";
		return event.pointerType !== "touch";
	}

	function resetTouch(ignore: boolean) {
		ignoreTouchSwipe = ignore;
		touch = null;
	}

	function resetTouchTracking() {
		resetTouch(false);
		lastPointerType = "";
		ignoreNextTouchStartFromPen = false;
	}

	function onpointerdown(event: PointerEvent) {
		lastPointerType = event.pointerType;
		ignoreNextTouchStartFromPen = event.pointerType === "pen";
		if (!dialog.popup.open || !dialog.popup.mounted || nestedDrawerOpen) {
			return;
		}
		const current = event.currentTarget as HTMLElement;
		const atPoint = getElementAtPoint(current.getRootNode(), event.clientX, event.clientY);
		// A pointer drag captures the pointer on press, so any swipe-ignore value ignores it.
		if (isPointerSwipeIgnored(atPoint) || event.pointerType === "touch") {
			return;
		}
		swipe.start(event);
	}

	function onpointermove(event: PointerEvent) {
		if (event.pointerType !== "touch") {
			swipe.move(event);
		}
	}

	function onpointerup(event: PointerEvent) {
		if (pointerEnd(event)) {
			swipe.end(event);
		}
	}

	function onpointercancel(event: PointerEvent) {
		if (pointerEnd(event)) {
			swipe.end(event);
		}
	}

	function ontouchstart(event: TouchEvent) {
		if (lastPointerType === "pen" && ignoreNextTouchStartFromPen) {
			ignoreNextTouchStartFromPen = false;
			resetTouch(false);
			return;
		}
		if (!dialog.popup.open || !dialog.popup.mounted || nestedDrawerOpen) {
			resetTouch(false);
			return;
		}
		const first = event.touches[0];
		if (!first) {
			return;
		}
		const root = event.currentTarget as HTMLElement;
		if (isTouchOnRangeInput(event, root)) {
			resetTouch(false);
			return;
		}
		const atPoint = getElementAtPoint(root.getRootNode(), first.clientX, first.clientY);
		// The composed target: inside a shadow root, `event.target` is retargeted to its host.
		const eventTarget = getTarget(event);
		const target = isElement(eventTarget) ? eventTarget : root;
		if (!contains(root, target)) {
			resetTouch(true);
			return;
		}
		virtualKeyboard?.onTouchStart(event);
		if (isTouchSwipeIgnored(atPoint, crossAxis)) {
			resetTouch(true);
			return;
		}
		ignoreTouchSwipe = false;
		const direction = drawer.swipeDirection;
		touch = startTouchState(
			{ x: first.clientX, y: first.clientY },
			target,
			atPoint,
			root,
			popup(),
			{ axis, crossAxis },
			(scrollTarget) => isAtSwipeStartEdge(getScrollMetrics(scrollTarget, axis), axis, direction),
		);
		swipe.start(event);
	}

	function ontouchend(event: TouchEvent) {
		virtualKeyboard?.onTouchEnd(event);
		resetTouchTracking();
		swipe.end(event);
	}

	function ontouchcancel(event: TouchEvent) {
		virtualKeyboard?.onTouchCancel();
		resetTouchTracking();
		swipe.end(event);
	}

	// The document's touch moves while the drawer is open, claimed before they reach the page.
	function attachTouchMove(root: HTMLElement) {
		if (!dialog.popup.open || !dialog.popup.mounted) {
			return;
		}
		return connectViewportTouchMove(root, {
			get nestedDrawerOpen() {
				return nestedDrawerOpen;
			},
			get axis() {
				return axis;
			},
			get direction() {
				return drawer.swipeDirection;
			},
			get touch() {
				return touch;
			},
			set touch(next) {
				touch = next;
			},
			get ignored() {
				return ignoreTouchSwipe;
			},
			virtualKeyboard,
			moveNative: swipe.moveNative,
		});
	}
	// The drawer's viewport: snap points and the virtual keyboard are measured in it.
	const attachViewport = attachRef<HTMLElement>(
		(element) => drawer.setViewportElement(element),
		() => drawer.viewportElement as HTMLElement | null,
	);

	// The progress of a drawer resting on a snap point (no swipe running), on the backdrop: after
	// the flush, as the Backdrop that opens with the drawer registers in the same update.
	$effect.pre(() => {
		const range = drawer.snapPointRange;
		if (!range || drawer.swipe.swiping) {
			return;
		}
		const progress =
			!dialog.popup.open || dialog.nestedInDialog ? 0 : (drawer.snapPointProgress ?? 0);
		// The frontmost drawer's height goes to the provider with the progress: read here, since
		// the microtask reads it untracked.
		void drawer.stack.frontmostHeight;
		return webScheduler.microtask(() => feedback.applyProgress(progress, true, false));
	});
	// An opening starts from a clean swipe: no leftover swipe variables or release.
	watch.pre(
		() => dialog.popup.open,
		(open) => {
			if (!open) {
				return;
			}
			// While Drawer.SwipeArea draws the opening popup, its swipe variables stay.
			if (!drawer.swipeAreaActive) {
				swipe.reset();
			}
			feedback.clearRelease();
		},
	);
	// A Viewport that goes away leaves no swipe progress or swiping mark behind.
	$effect.pre(() => () => {
		provider?.setVisualState({ swipeProgress: 0, frontmostHeight: 0 });
		feedback.setBackdropSwiping(false);
		feedback.finishNestedSwipe();
	});
	// A pending check of a controlled close never outlives the Viewport.
	$effect(() => () => release.destroy());
</script>

{#if portal.mounted}
	<Part
		tag="div"
		bind:ref
		state={dialog.viewportState}
		attrs={drawerViewportStateMapping}
		role="presentation"
		hidden={!dialog.popup.mounted}
		{style}
		{onpointerdown}
		{onpointermove}
		{onpointerup}
		{onpointercancel}
		{ontouchstart}
		{ontouchend}
		{ontouchcancel}
		{@attach attachTouchMove}
		{@attach attachViewport}
		user={rest}
	/>
{/if}
