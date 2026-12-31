<!--
  @component
  A container viewport for toasts. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent, Renderable } from "@opentui/core";
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import { ViewportActivity } from "@sohedra/primitives-core/toast";
	import { elementOf, useRenderer, useTerminal } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { on } from "svelte/events";

	import {
		addPopupTab,
		attachmentProps,
		isMouseOver,
		isWithin,
		type OpenTUITypes,
		Part,
		skipInTabOrder,
		usePlatform,
	} from "../../foundation/kernel/index.js";
	import { ToastPortalContext, ToastProviderContext } from "./toast-context.js";
	import type { ToastViewportProps } from "./toast-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ToastViewportProps = $props();

	// 2. Store and context
	const provider = ToastProviderContext.get("Toast.Viewport");
	const platform = usePlatform();
	const activity = new ViewportActivity<OpenTUITypes>({ provider, platform });
	activity.connect();

	// 4. Own wiring
	const renderer = useRenderer();
	const { record } = platform.focus;
	const hasEndingToasts = $derived(
		provider.toasts.some((toast) => toast.transitionStatus === "ending"),
	);
	/** Boundary: a viewport is a box, or what a `render` snippet put in its place. */
	const boxOf = (element: OpenTUIElement | null) =>
		(element?.renderable ?? null) as Renderable | null;

	/** Where the mouse was last on the toasts, until it leaves them. */
	let mouse: MouseEvent | null = null;
	function onMouseOver(event: MouseEvent) {
		mouse = event;
		activity.pointerEntered();
	}
	function leave() {
		mouse = null;
		activity.pointerLeft();
	}
	/** The mouse left the viewport, or a toast that closed left the mouse outside it. */
	function leaveIfOutside(event: MouseEvent | null) {
		const box = boxOf(provider.viewport);
		if (mouse && event && box && !isMouseOver(event, box)) {
			leave();
		}
	}
	/** The main button is held on the toasts: they stay as they are though the mouse drags one off them. */
	function onMouseDown({ button }: MouseEvent) {
		activity.pointerPressed(button === 0);
	}
	// The mouse elsewhere in the app, also on what lies over the viewport: OpenTUI names that alone,
	// and tells nothing of leaving a toast that closed.
	$effect(() => {
		if (provider.isEmpty) return;
		const onMouse = (event: MouseEvent) => {
			// The button is up: its release went elsewhere.
			if (event.type === "move") {
				activity.touchEnded();
			}
			const box = boxOf(provider.viewport);
			if (mouse && box && !isWithin(event.target, box)) {
				leave();
			}
		};
		// Boundary: Svelte's `on` names the DOM's types; an app that `render` started has its root.
		const root = elementOf(renderer.root) as never;
		const offs = [on(root, "MouseMove", onMouse as never), on(root, "MouseOver", onMouse as never)];
		return () => {
			for (const off of offs) {
				off();
			}
		};
	});

	// F6 anywhere moves focus to the toasts and back, while there are some.
	$effect(() => {
		if (provider.isEmpty) return;
		const onKey = (event: KeyEvent) => {
			if (event.name !== "f6" || event.defaultPrevented) return;
			if (!record.within(provider.viewport)) {
				activity.focusShortcut(record.element);
			} else if (provider.prevFocusElement === null) {
				renderer.currentFocusedRenderable?.blur();
			} else if (!activity.returnKeyPressed()) return;
			event.preventDefault();
		};
		renderer.keyInput.on("keypress", onKey);
		return () => void renderer.keyInput.off("keypress", onKey);
	});

	// Focus in the viewport that a key brought expands it and pauses the timers.
	watch(
		[() => record.within(provider.viewport), () => record.visible],
		([isInside, isVisible]) => {
			if (isInside) {
				activity.focusEntered(isVisible);
			} else {
				activity.focusLeft(false);
			}
		},
		{ lazy: true },
	);

	// What waited for toasts to go goes on once they're gone.
	watch(
		() => hasEndingToasts,
		() => activity.endingToastsChanged(),
	);

	const terminal = useTerminal();
	const isInPortal = ToastPortalContext.current();
	// The Portal's box has no height: in its layout the toasts would have none, and its bottom is the screen's top.
	const after = $derived(
		isInPortal && typeof rest.bottom === "number"
			? { bottom: rest.bottom - terminal.height }
			: undefined,
	);

	const attachments = attachmentProps((element) => {
		const container = boxOf(element)!;
		provider.setViewport(element);
		// Tab past an end of the toasts goes back to where F6 came from.
		const leaveOrder = addPopupTab(renderer, {
			container,
			isOpen: () => record.within(provider.viewport),
			traps: () => false,
			trigger: () => boxOf(provider.prevFocusElement),
			isNestedIn: () => false,
		});
		const show = skipInTabOrder(container, () => true);
		return () => {
			provider.setViewport(null);
			leaveOrder();
			show();
		};
	});
</script>

<Part
	bind:ref
	state={provider.viewportState}
	focusable
	position={isInPortal ? "absolute" : undefined}
	{onMouseOver}
	onMouseMove={onMouseOver}
	onMouseOut={leaveIfOutside}
	onSizeChange={() => leaveIfOutside(mouse)}
	{onMouseDown}
	onMouseUp={activity.touchEnded}
	{...attachments}
	user={rest}
	{after}
/>
