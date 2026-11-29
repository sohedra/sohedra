<!--
  Places a PreviewCard part for the conformance suite in a Root open unless the props say
  `open: false`, for `triggerId` from the first render; `level` puts it beside that trigger inside
  the kept-mounted Portal, its Positioner or its Popup.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { PreviewCard } from "#lib/components/preview-card/index.js";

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

<PreviewCard.Root open={partProps.open !== false} {triggerId}>
	{#if level === "root"}
		{@render children()}
	{:else}
		<PreviewCard.Trigger id={triggerId}>Trigger</PreviewCard.Trigger>
		<PreviewCard.Portal keepMounted>
			{#if level === "portal"}
				{@render children()}
			{:else}
				<PreviewCard.Positioner>
					{#if level === "positioner"}
						{@render children()}
					{:else}
						<PreviewCard.Popup>{@render children()}</PreviewCard.Popup>
					{/if}
				</PreviewCard.Positioner>
			{/if}
		</PreviewCard.Portal>
	{/if}
</PreviewCard.Root>
