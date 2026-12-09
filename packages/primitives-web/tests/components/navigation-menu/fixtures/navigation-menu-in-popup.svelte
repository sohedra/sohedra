<!--
  A top-level navigation menu with one link inside an open Popover or PreviewCard popup, which the
  variants fixture's menus (with the popup inside the menu) can't show. `onLinkClick` runs on the
  link's click.
-->
<script lang="ts">
	import { NavigationMenu } from "#lib/components/navigation-menu/index.js";
	import { Popover } from "#lib/components/popover/index.js";
	import { PreviewCard } from "#lib/components/preview-card/index.js";

	let {
		container,
		onLinkClick,
	}: { container: "popover" | "preview-card"; onLinkClick: (event: MouseEvent) => void } = $props();
</script>

{#snippet menu()}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item>
				<NavigationMenu.Link href="#destination" onclick={onLinkClick}
					>Destination</NavigationMenu.Link
				>
			</NavigationMenu.Item>
		</NavigationMenu.List>
	</NavigationMenu.Root>
{/snippet}

{#if container === "popover"}
	<Popover.Root defaultOpen>
		<Popover.Trigger>Open</Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup>{@render menu()}</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
{:else}
	<PreviewCard.Root defaultOpen>
		<PreviewCard.Trigger href="#preview">Preview</PreviewCard.Trigger>
		<PreviewCard.Portal>
			<PreviewCard.Positioner>
				<PreviewCard.Popup>{@render menu()}</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	</PreviewCard.Root>
{/if}
