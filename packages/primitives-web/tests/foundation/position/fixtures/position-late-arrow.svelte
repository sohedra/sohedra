<!--
  An open Popover above a fixed 40×20 anchor (5px collision and arrow padding, no fallback axis,
  anchor tracking off) whose Arrow `toggleArrow()` mounts and unmounts, which the demo can't place:
  `anchorLeft` moves the anchor; `switchAnchor` anchors to an element off the page until then.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";

	let { switchAnchor = false, anchorLeft = 100 }: { switchAnchor?: boolean; anchorLeft?: number } =
		$props();

	let offscreen: HTMLElement | null = $state(null);
	let anchor: HTMLElement | null = $state(null);
	let arrowMounted = $state(false);

	/** Mounts the Arrow, or unmounts it. */
	export function toggleArrow() {
		arrowMounted = !arrowMounted;
	}
</script>

<div
	bind:this={offscreen}
	style="position: fixed; left: 100px; top: -1000px; width: 40px; height: 20px"
></div>
<div
	bind:this={anchor}
	data-testid="anchor"
	style="position: fixed; left: {anchorLeft}px; top: 100px; width: 40px; height: 20px"
>
	anchor
</div>
<Popover.Root open>
	<Popover.Portal>
		<Popover.Positioner
			data-testid="positioner"
			anchor={switchAnchor && !arrowMounted ? offscreen : anchor}
			positionMethod="fixed"
			side="top"
			collisionPadding={5}
			arrowPadding={5}
			disableAnchorTracking
			collisionAvoidance={{ fallbackAxisSide: "none" }}
		>
			<Popover.Popup style="width: 200px; height: 50px">
				{#if arrowMounted}
					<Popover.Arrow data-testid="arrow" style="width: 10px; height: 5px" />
				{/if}
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
