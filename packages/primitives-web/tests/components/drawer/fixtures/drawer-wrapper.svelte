<!--
  Places a Drawer part as the original's conformance trees do: in a non-modal Drawer.Root that is open
  unless the part's props say `open: false`. `layout` puts the part in the Root, in a kept-mounted
  Portal > Viewport (a Popup), in a Portal (a Viewport, before a Popup), in a Portal > Viewport >
  Popup (Content), or in a Drawer.Provider whose drawer is open while `active` isn't `false`
  (Indent and IndentBackground). Outside presses on the part don't close the drawer.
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
