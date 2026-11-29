<!--
  Places a Dialog part within a non-modal Dialog.Root that is open unless the part's props say
  `open: false` (`<Dialog.Root open modal={false}>{node}</Dialog.Root>`).
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import type { DialogRootChangeEventDetails } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		children,
		partProps,
		layout = "root",
		keepMounted = false,
		withTrigger = false,
		triggerId,
		ignoreOutsidePress = false,
	}: {
		children: Snippet;
		partProps: Record<string, unknown>;
		layout?: "root" | "portal" | "popup" | "before-popup";
		keepMounted?: boolean;
		withTrigger?: boolean;
		triggerId?: string;
		ignoreOutsidePress?: boolean;
	} = $props();

	const onOpenChange = (open: boolean, details: DialogRootChangeEventDetails) => {
		if (ignoreOutsidePress && !open && details.reason === "outside-press") {
			details.cancel();
		}
	};
</script>

<Dialog.Root open={partProps.open !== false} modal={false} {triggerId} {onOpenChange}>
	{#if withTrigger}<Dialog.Trigger id={triggerId} data-testid="wrapper-trigger"
			>Trigger</Dialog.Trigger
		>{/if}
	{#if layout === "root"}
		{@render children()}
	{:else}
		<Dialog.Portal {keepMounted}>
			{#if layout === "portal"}
				{@render children()}
			{:else if layout === "popup"}
				<Dialog.Popup>{@render children()}</Dialog.Popup>
			{:else}
				{@render children()}
				<Dialog.Popup />
			{/if}
		</Dialog.Portal>
	{/if}
</Dialog.Root>
