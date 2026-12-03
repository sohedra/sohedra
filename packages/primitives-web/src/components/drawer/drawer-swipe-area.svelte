<!--
	@component
	An invisible area that listens for swipe gestures to open the drawer. Renders a `<div>`
	element.
-->
<script lang="ts">
	import {
		type DrawerSwipeAreaState,
		isHorizontalSwipe,
		MIN_SWIPE_START_DISTANCE,
		OPPOSITE_SWIPE_DIRECTION,
		resolveClosedOffset,
		swipeAreaMovement,
		swipeAreaOpens,
		swipeOpenThreshold,
	} from "@sohedra/primitives-core/drawer";
	import {
		getDisplacement,
		type SwipeDirection,
		SwipeInteraction,
	} from "@sohedra/primitives-core/foundation/gesture";
	import { REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { untrack } from "svelte";
	import { on } from "svelte/events";

	import { getElementTransform } from "../../foundation/gesture/index.js";
	import {
		ownerDocument,
		createChangeEventDetails,
		isVirtualClick,
		Part,
	} from "../../foundation/kernel/index.js";
	import { DrawerPopupCssVariables, drawerSwipeAreaStateMapping } from "./drawer-attributes.js";
	import { DrawerProviderContext, DrawerRootContext } from "./drawer-context.js";
	import { SwipeAreaStyles } from "./drawer-swipe-area-styles.js";
	import { useDrawerSwipe } from "./drawer-swipe.js";
	import type { DrawerSwipeAreaProps } from "./drawer-types.js";

	// 1. Props
	let {
		id: idProp,
		disabled = false,
		swipeDirection,
		ref = $bindable(null),
		...rest
	}: DrawerSwipeAreaProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const drawer = DrawerRootContext.get("Drawer.SwipeArea");
	const dialog = drawer.dialog;
	const provider = DrawerProviderContext.getOr(null);
	const id = $derived(idProp ?? sohedraId(uid));

	// The area's own swipe: whether it runs and its direction.
	const swipe = new SwipeInteraction();
	const openDirection: SwipeDirection = $derived(
		swipeDirection ?? OPPOSITE_SWIPE_DIRECTION[drawer.swipeDirection],
	);
	const dismissDirection = $derived(OPPOSITE_SWIPE_DIRECTION[openDirection]);
	let active = $state(false);
	const enabled = $derived(!disabled && (!dialog.popup.open || active));

	// What the area draws on the popup, the backdrop and the provider while it is swiped open.
	const styles = new SwipeAreaStyles(drawer, provider);
	// Local bookkeeping: the gesture.
	let element: HTMLElement | null = null;
	let startEvent: PointerEvent | TouchEvent | null = null;
	let openedBySwipe = false;
	let delta = { x: 0, y: 0 };
	let closedOffset: number | null = null;
	let releaseGuard: () => void = () => {};

	const popupSize = (popup: HTMLElement | null) => {
		if (!popup) {
			return null;
		}
		const size = isHorizontalSwipe(dismissDirection) ? popup.offsetWidth : popup.offsetHeight;
		return size > 0 ? size : null;
	};

	// Outside presses stay off from the gesture's start until the press after its release, whose
	// click would otherwise dismiss the drawer it just opened.
	function suspendDismiss() {
		releaseGuard();
		dialog.suspendOutsidePress(true);
	}

	function resumeDismissAfterRelease() {
		releaseGuard();
		const doc = ownerDocument(element);
		// The release's own click has no press: wait for the next press, or a keyboard click.
		const restore = (event?: MouseEvent) => {
			if (event?.type === "click" && event.detail !== 0 && !isVirtualClick(event)) {
				return;
			}
			releaseGuard = () => {};
			offPointer();
			offClick();
			dialog.suspendOutsidePress(false);
		};
		const offPointer = on(doc, "pointerdown", () => restore(), { capture: true });
		const offClick = on(doc, "click", restore, { capture: true });
		releaseGuard = restore;
	}

	// Draws the popup following the finger.
	function applyMovement() {
		const popup = dialog.popup.popupElement as HTMLElement | null;
		if (!popup || !dialog.popup.open || !dialog.popup.mounted) {
			return;
		}
		if (closedOffset == null) {
			const transform = getElementTransform(popup);
			const horizontal = isHorizontalSwipe(dismissDirection);
			closedOffset = resolveClosedOffset(popupSize(popup), horizontal ? transform.x : transform.y);
		}
		if (closedOffset !== null) {
			styles.apply(popup, swipeAreaMovement(openDirection, delta.x, delta.y, closedOffset));
		}
	}

	function setOpen(open: boolean, event: PointerEvent | TouchEvent | null) {
		const details = createChangeEventDetails(
			REASONS.swipe,
			event as PointerEvent | TouchEvent,
			element ?? undefined,
		);
		drawer.setOpen(open, details);
	}

	function resetInteraction() {
		startEvent = null;
		openedBySwipe = false;
		closedOffset = null;
		active = false;
	}

	function finish() {
		resetInteraction();
		resumeDismissAfterRelease();
		delta = { x: 0, y: 0 };
		styles.clear();
	}

	// 3. Shared behaviours
	// The swipe: a swipe towards the drawer opens it, and the release keeps it open or closes it.
	const gesture = useDrawerSwipe(swipe, {
		get enabled() {
			return enabled;
		},
		get directions() {
			return [openDirection];
		},
		get element() {
			return element;
		},
		trackDrag: false,
		movementCssVars: {
			x: DrawerPopupCssVariables.swipeMovementX,
			y: DrawerPopupCssVariables.swipeMovementY,
		},
		onSwipeStart(event) {
			suspendDismiss();
			startEvent = event;
			openedBySwipe = false;
			active = true;
			delta = { x: 0, y: 0 };
		},
		onProgress(_progress, details) {
			untrack(() => {
				if (!details || !startEvent) {
					return;
				}
				delta = { x: details.deltaX, y: details.deltaY };
				if (details.direction !== openDirection) {
					return;
				}
				const displacement = getDisplacement(openDirection, details.deltaX, details.deltaY);
				if (!openedBySwipe && displacement < MIN_SWIPE_START_DISTANCE) {
					return;
				}
				if (!openedBySwipe && !dialog.popup.open) {
					openedBySwipe = true;
					setOpen(true, startEvent);
				}
				applyMovement();
			});
		},
		onRelease(release) {
			untrack(() => {
				const opens = swipeAreaOpens({
					...release,
					openDirection,
					threshold: swipeOpenThreshold(popupSize(dialog.popup.popupElement as HTMLElement | null)),
					disabled,
				});
				if (opens) {
					if (!dialog.popup.open) {
						setOpen(true, release.event);
					}
				} else if (openedBySwipe && dialog.popup.open) {
					setOpen(false, release.event);
				}
				finish();
			});
			return false;
		},
		onCancel: () => untrack(finish),
	});

	// 4. Own wiring
	// Named apart from `$state`, which this script also uses.
	const areaState: DrawerSwipeAreaState = $derived({
		open: dialog.popup.open,
		swiping: swipe.swiping,
		swipeDirection: openDirection,
		disabled,
	});
	// A disabled area lets pointer input through; touches pan along the other axis natively.
	const style = $derived(
		`${enabled ? "" : "pointer-events: none; "}touch-action: ${
			isHorizontalSwipe(openDirection) ? "pan-y" : "pan-x"
		}`,
	);

	function onpointerdown(event: PointerEvent) {
		if (event.pointerType === "touch") {
			return;
		}
		gesture.start(event);
		// Keeps native text selection and drags from competing with the swipe.
		if (event.cancelable) {
			event.preventDefault();
		}
	}
	function onpointermove(event: PointerEvent) {
		if (event.pointerType !== "touch") {
			gesture.move(event);
		}
	}
	function onpointerup(event: PointerEvent) {
		if (event.pointerType !== "touch") {
			gesture.end(event);
		}
	}
	function onpointercancel(event: PointerEvent) {
		if (event.pointerType !== "touch") {
			gesture.end(event);
		}
	}
	const ontouchstart = (event: TouchEvent) => gesture.start(event);
	const ontouchmove = (event: TouchEvent) => gesture.move(event);
	const ontouchend = (event: TouchEvent) => gesture.end(event);
	const ontouchcancel = (event: TouchEvent) => gesture.end(event);

	// Registration as one of the drawer's triggers, and the gesture's element.
	function attachSwipeArea(node: HTMLElement) {
		element = node;
		const unregister = dialog.popup.registerTrigger(id, node, { payload: undefined });
		return () => {
			unregister();
			if (element === node) {
				element = null;
			}
		};
	}

	// The render that opens the drawer resets the popup's swipe variables: re-apply the drag.
	$effect.pre(() => {
		// The render that mounts the popup, or gives it a new element, resets its swipe variables.
		void dialog.popup.mounted;
		void dialog.popup.popupElement;
		if (active && untrack(() => styles.applied)) {
			untrack(applyMovement);
		}
	});
	// A disabled area (or one whose drawer opened another way) ends its gesture and clears what it
	// drew.
	$effect.pre(() => {
		if (enabled) {
			return;
		}
		untrack(() => {
			if (active) {
				resumeDismissAfterRelease();
			}
			gesture.reset();
			delta = { x: 0, y: 0 };
			styles.clear();
			resetInteraction();
		});
	});
	// Outside presses are never left off once the area goes away.
	$effect(() => () => {
		releaseGuard();
		dialog.suspendOutsidePress(false);
	});
</script>

<Part
	tag="div"
	bind:ref
	state={areaState}
	attrs={drawerSwipeAreaStateMapping}
	role="presentation"
	aria-hidden={true}
	{style}
	{onpointerdown}
	{onpointermove}
	{onpointerup}
	{onpointercancel}
	{ontouchstart}
	{ontouchmove}
	{ontouchend}
	{ontouchcancel}
	{@attach attachSwipeArea}
	{id}
	user={rest}
/>
