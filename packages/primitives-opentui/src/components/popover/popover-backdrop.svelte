<!--
  @component
  An overlay displayed beneath the popover, over the whole screen. Renders a `<box>` element.
-->
<script lang="ts">
	import { useRenderer } from "@sohedra/svelte-opentui";

	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverBackdropProps } from "./popover-types.js";

	// 1. Props
	let { children, ...rest }: PopoverBackdropProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Backdrop");

	// 4. Own wiring
	const renderer = useRenderer();
	let screen = $state({ width: renderer.width, height: renderer.height });

	// The backdrop covers the screen, again after each resize.
	$effect(() => {
		const resize = (width: number, height: number) => (screen = { width, height });
		renderer.on("resize", resize);
		return () => void renderer.off("resize", resize);
	});

	// Spread, as svelte-check lowercases an attribute written on an element.
	const cover = $derived({ position: "absolute" as const, left: 0, top: 0, ...screen });
</script>

<box {...rest} {...cover} visible={popover.popup.mounted}
	>{@render children?.({ state: popover.backdropState })}</box
>
