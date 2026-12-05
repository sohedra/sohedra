<!--
  `usePositioner` in an open Popover.Root: a fixed 20×20 `anchor` near the viewport's bottom right
  and a 100px wide `floating` element that "Shrink" shortens from 100px to 10px.
-->
<script lang="ts">
	import {
		type Align,
		initialPosition,
		type LazyFlip,
		PositionerStore,
		type Side,
	} from "@sohedra/primitives-core/foundation/position";

	import { PopoverRootContext } from "#lib/components/popover/popover-context.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";
	import { usePositioner } from "#lib/foundation/position/position-positioner.svelte.js";

	let {
		side = "right",
		align = "start",
		lazyFlip = true,
	}: { side?: Side; align?: Align; lazyFlip?: LazyFlip } = $props();

	const popup = PopoverRootContext.get("LazyFlipProbe").popup;
	let anchor: HTMLElement | null = $state.raw(null);
	let shrunk = $state(false);
	const height = $derived(shrunk ? 10 : 100);

	// The first position only: later ones come from the positioning.
	// svelte-ignore state_referenced_locally
	const positioner = new PositionerStore<WebTypes>(() => ({ keepMounted: false }), {
		initial: initialPosition({ side, align, rtl: false }),
		popup,
	});
	positioner.connect();
	const positioning = usePositioner(
		positioner,
		() => ({
			anchor,
			positionMethod: "fixed",
			side,
			align,
			collisionPadding: 5,
			collisionAvoidance: { fallbackAxisSide: "none" },
			keepMounted: false,
			rtl: false,
			lazyFlip,
		}),
		{ popup },
	);
</script>

<div
	{@attach (element) => {
		anchor = element;
	}}
	data-testid="anchor"
	style="position: fixed; right: 200px; bottom: 30px; width: 20px; height: 20px"
>
	anchor
</div>
<div
	{...positioning.props}
	data-testid="floating"
	data-side={positioner.side}
	data-align={positioner.align}
	style="{positioning.style}; width: 100px; height: {height}px"
>
	floating
</div>
<button type="button" onclick={() => (shrunk = true)}>Shrink</button>
