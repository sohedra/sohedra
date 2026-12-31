<!--
  @component
  A container viewport for toasts. Renders a `<view>` element.
-->
<script lang="ts">
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import { ViewportActivity } from "@sohedra/primitives-core/toast";
	import { page, type LynxTouchEvent } from "@sohedra/svelte-lynx";
	import { on } from "svelte/events";

	import {
		attachmentProps,
		lynxPlatform,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { ToastViewportCssVariables } from "./toast-attributes.js";
	import { ToastProviderContext } from "./toast-context.js";
	import { useDesktopViewport } from "./toast-desktop.svelte.js";
	import type { ToastViewportProps } from "./toast-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ToastViewportProps = $props();

	// 2. Store and context
	const provider = ToastProviderContext.get("Toast.Viewport");
	const activity = new ViewportActivity<LynxTypes>({ provider, platform: lynxPlatform });
	activity.connect();

	// 3. Shared behaviours
	const desktop = useDesktopViewport(provider, activity);

	// 4. Own wiring
	const hasEndingToasts = $derived(
		provider.toasts.some((toast) => toast.transitionStatus === "ending"),
	);

	// A finger on a toast expands the stack and pauses its timers, until one goes down elsewhere.
	function ontouchstart() {
		activity.pointerPressed(true);
		activity.pointerEntered();
	}

	// A finger elsewhere on the page, while there are toasts.
	$effect(() => {
		if (provider.isEmpty) return;
		return on(page, "touchstart", ({ target }: LynxTouchEvent) => {
			if (!provider.viewport?.contains(target)) {
				provider.touchedOutside();
			}
		});
	});

	// What waited for toasts to animate out goes on once they're gone.
	watch(
		() => hasEndingToasts,
		() => activity.endingToastsChanged(),
	);

	const attachments = attachmentProps((element) => {
		provider.setViewport(element);
		return () => provider.setViewport(null);
	});
	const style = $derived.by(() => {
		const frontmostHeight = provider.toasts[0]?.height;
		return frontmostHeight
			? `${ToastViewportCssVariables.frontmostHeight}: ${frontmostHeight}px`
			: undefined;
	});
</script>

<Part
	bind:ref
	state={provider.viewportState}
	{style}
	event-through
	{ontouchstart}
	ontouchend={activity.touchEnded}
	ontouchcancel={activity.touchEnded}
	{...desktop}
	{...attachments}
	user={rest}
/>
