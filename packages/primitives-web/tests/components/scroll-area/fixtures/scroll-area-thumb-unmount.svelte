<!--
  A thumb whose own handler unmounts what it sits in and flushes at once: the scrollbar on
  `pointermove`, or the viewport on `pointerup`. The demo cannot unmount from inside a handler.
-->
<script lang="ts">
	import { flushSync } from "svelte";

	import { ScrollArea } from "#lib/components/scroll-area/index.js";

	let { unmountOn }: { unmountOn: "pointermove" | "pointerup" } = $props();

	let mounted = $state(true);

	function unmount() {
		mounted = false;
		flushSync();
	}
</script>

<ScrollArea.Root>
	{#if unmountOn === "pointermove" || mounted}
		<ScrollArea.Viewport
			data-testid="viewport"
			style={unmountOn === "pointerup" ? "scroll-snap-type: y mandatory" : undefined}
		/>
	{/if}
	{#if unmountOn === "pointerup" || mounted}
		<ScrollArea.Scrollbar keepMounted data-testid="scrollbar">
			<ScrollArea.Thumb
				data-testid="thumb"
				onpointermove={unmountOn === "pointermove" ? unmount : undefined}
				onpointerup={unmountOn === "pointerup" ? unmount : undefined}
			/>
		</ScrollArea.Scrollbar>
	{/if}
</ScrollArea.Root>
