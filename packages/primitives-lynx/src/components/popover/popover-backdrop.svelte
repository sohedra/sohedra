<!--
  @component
  An overlay displayed beneath the popover, over the whole screen. Renders a `<view>` element.
-->
<script lang="ts">
	import { coverSize } from "../../foundation/portal/index.js";
	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverBackdropProps } from "./popover-types.js";

	// 1. Props
	let { style, children, ...rest }: PopoverBackdropProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Backdrop");
	const popup = popover.popup;

	// 4. Own wiring
	// It covers the screen from the layer's origin; the user's `style` comes after, hiding last.
	const cover = `position: absolute; left: 0; top: 0; ${coverSize()}`;

	// Lynx answers a placement some frames after the popup mounts; the two show in the same frame.
	// Not `visibility: hidden`, which would let a tap through to the page until then.
	const waiting = $derived(popup.positionerClaim.current?.position.isPositioned === false);
	const hidden = $derived(popup.mounted ? waiting && "opacity: 0" : "display: none");
</script>

<!-- Not `event-through`, unlike its layer's view: a tap outside the popup lands here. -->
<view {...rest} style={[cover, style, hidden].filter(Boolean).join("; ")} event-through={false}
	>{@render children?.({ state: popover.backdropState })}</view
>
