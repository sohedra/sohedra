<!--
  An open Tooltip.Root with a part outside the one it must be placed within, which the demo never
  renders: a Popup outside a Positioner, or a Positioner outside a Portal.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";

	let { variant }: { variant: "popup-without-positioner" | "positioner-without-portal" } = $props();
</script>

<Tooltip.Root open>
	{#if variant === "popup-without-positioner"}
		<Tooltip.Portal>
			<Tooltip.Popup />
		</Tooltip.Portal>
	{:else}
		<Tooltip.Positioner />
	{/if}
</Tooltip.Root>
