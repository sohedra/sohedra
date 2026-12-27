<!--
  @component
  A container viewport for toasts. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent, Renderable } from "@opentui/core";
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import { ViewportActivity } from "@sohedra/primitives-core/toast";
	import { useRenderer } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import {
		addPopupTab,
		attachmentProps,
		isMouseOver,
		type OpenTUITypes,
		Part,
		skipInTabOrder,
		usePlatform,
	} from "../../foundation/kernel/index.js";
	import { ToastProviderContext } from "./toast-context.js";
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

	function onMouseOut(event: MouseEvent) {
		const box = boxOf(provider.viewport);
		if (box && !isMouseOver(event, box)) activity.pointerLeft();
	}

	// F6 anywhere moves focus to the toasts and back, while there are some.
	$effect(() => {
		if (provider.isEmpty) return;
		const onKey = (event: KeyEvent) => {
			if (event.name !== "f6" || event.defaultPrevented) return;
			if (!record.within(provider.viewport)) activity.focusShortcut(record.element);
			else if (!activity.returnKeyPressed()) return;
			event.preventDefault();
		};
		renderer.keyInput.on("keypress", onKey);
		return () => void renderer.keyInput.off("keypress", onKey);
	});

	// Focus in the viewport that a key brought expands it and pauses the timers.
	watch(
		[() => record.within(provider.viewport), () => record.visible],
		([isInside, isVisible]) => {
			if (isInside) activity.focusEntered(isVisible);
			else activity.focusLeft(false);
		},
		{ lazy: true },
	);

	// What waited for toasts to go goes on once they're gone.
	watch(
		() => hasEndingToasts,
		() => activity.endingToastsChanged(),
	);

	const attachments = attachmentProps((element) => {
		const container = boxOf(element)!;
		provider.setViewport(element);
		// Tab past an end of the toasts goes back to where F6 came from.
		const leaveOrder = addPopupTab(renderer, {
			container,
			isOpen: () => provider.prevFocusElement !== null,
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
	onMouseOver={activity.pointerEntered}
	onMouseMove={activity.pointerEntered}
	{onMouseOut}
	onMouseDown={() => activity.pointerPressed(false)}
	{...attachments}
	user={rest}
/>
