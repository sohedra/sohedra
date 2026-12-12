<!--
  @component
  An overlay displayed beneath the popover, over the whole screen. Renders a `<view>` element.
-->
<script lang="ts">
	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverBackdropProps } from "./popover-types.js";

	// 1. Props
	let { style, children, ...rest }: PopoverBackdropProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Backdrop");

	// 4. Own wiring
	// It covers the screen from the layer's origin; the user's `style` comes after, hiding last.
	const cover = "position: absolute; left: 0; top: 0; width: 100vw; height: 100vh";
</script>

<!-- Not `event-through`, unlike its layer's view: a tap outside the popup lands here. -->
<view
	{...rest}
	style={[cover, style, !popover.popup.mounted && "display: none"].filter(Boolean).join("; ")}
	event-through={false}>{@render children?.({ state: popover.backdropState })}</view
>
