<!--
  Places a Drawer part in a non-modal Drawer.Root that
  is open unless the part's props say `open: false`.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import type { DrawerRootChangeEventDetails } from "#lib/components/drawer/drawer-types.js";
	import { Drawer } from "#lib/components/drawer/index.js";

	let {
		children,
		partProps,
		layout = "root",
	}: {
		children: Snippet;
		partProps: Record<string, unknown>;
		layout?: "root" | "viewport" | "portal" | "popup" | "provider";
	} = $props();

	const onOpenChange = (open: boolean, details: DrawerRootChangeEventDetails) => {
		if (!open && details.reason === "outside-press") {
			details.cancel();
		}
	};
</script>

{#if layout === "provider"}
	<Drawer.Provider>
		<Drawer.Root open={partProps.active !== false} modal={false} />
		{@render children()}
	</Drawer.Provider>
{:else}
	<Drawer.Root open={partProps.open !== false} modal={false} {onOpenChange}>
		{#if layout === "root"}
			{@render children()}
		{:else}
			<Drawer.Portal keepMounted>
				{#if layout === "viewport"}
					<Drawer.Viewport>{@render children()}</Drawer.Viewport>
				{:else if layout === "portal"}
					{@render children()}
					<Drawer.Popup />
				{:else}
					<Drawer.Viewport><Drawer.Popup>{@render children()}</Drawer.Popup></Drawer.Viewport>
				{/if}
			</Drawer.Portal>
		{/if}
	</Drawer.Root>
{/if}
