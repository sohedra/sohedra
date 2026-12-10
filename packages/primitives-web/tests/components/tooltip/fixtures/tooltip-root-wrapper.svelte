<!--
  Places a Tooltip part for the conformance suite in a Root open unless the props say
  `open: false`, for `triggerId` from the first render; `level` puts it beside that trigger inside
  the kept-mounted Portal, its Positioner or its Popup.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Tooltip } from "#lib/components/tooltip/index.js";

	let {
		children,
		partProps,
		level = "root",
		triggerId,
	}: {
		children: Snippet;
		partProps: Record<string, unknown>;
		level?: "root" | "portal" | "positioner" | "popup";
		triggerId?: string;
	} = $props();
</script>

<Tooltip.Root open={partProps.open !== false} {triggerId}>
	{#if level === "root"}
		{@render children()}
	{:else}
		<Tooltip.Trigger id={triggerId}>Trigger</Tooltip.Trigger>
		<Tooltip.Portal keepMounted>
			{#if level === "portal"}
				{@render children()}
			{:else}
				<Tooltip.Positioner>
					{#if level === "positioner"}
						{@render children()}
					{:else}
						<Tooltip.Popup>{@render children()}</Tooltip.Popup>
					{/if}
				</Tooltip.Positioner>
			{/if}
		</Tooltip.Portal>
	{/if}
</Tooltip.Root>
