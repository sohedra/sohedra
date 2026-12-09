<!-- The MenuPopupEnterTransition trees: a menu ("Trigger", popup `menu-popup`) holding an "Item" (unless `withItem` is false) and a submenu ("Submenu" trigger, popup `submenu-popup` with a "Sub… -->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { Menu } from "#lib/components/menu/index.js";

	let {
		defaultOpen = false,
		keepMounted = false,
		withItem = true,
		submenu,
		submenuOpen = $bindable(),
		showPopup = true,
		css,
	}: {
		defaultOpen?: boolean;
		keepMounted?: boolean;
		withItem?: boolean;
		submenu: "none" | "default-open" | "closed" | "bound" | "bound-default-open";
		submenuOpen?: boolean;
		showPopup?: boolean;
		css?: string;
	} = $props();

	/** The `<style>{css}</style>`, as an element the attachment adds and removes. */
	function styleSheet(text: string | undefined): Attachment<HTMLElement> {
		return (node) => {
			if (!text) {
				return;
			}
			const style = document.createElement("style");
			style.textContent = text;
			node.prepend(style);
			return () => style.remove();
		};
	}
</script>

{#snippet submenuContent()}
	<Menu.SubmenuTrigger>Submenu</Menu.SubmenuTrigger>
	{#if showPopup}
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup data-testid="submenu-popup">
					<Menu.Item>Sub item</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	{/if}
{/snippet}

<div {@attach styleSheet(css)}>
	<Menu.Root {defaultOpen}>
		<Menu.Trigger>Trigger</Menu.Trigger>
		<Menu.Portal {keepMounted}>
			<Menu.Positioner>
				<Menu.Popup data-testid="menu-popup">
					{#if withItem}<Menu.Item>Item</Menu.Item>{/if}
					{#if submenu === "default-open"}
						<Menu.SubmenuRoot defaultOpen>{@render submenuContent()}</Menu.SubmenuRoot>
					{:else if submenu === "closed"}
						<Menu.SubmenuRoot>{@render submenuContent()}</Menu.SubmenuRoot>
					{:else if submenu === "bound"}
						<Menu.SubmenuRoot bind:open={submenuOpen}>{@render submenuContent()}</Menu.SubmenuRoot>
					{:else if submenu === "bound-default-open"}
						<Menu.SubmenuRoot bind:open={submenuOpen} defaultOpen
							>{@render submenuContent()}</Menu.SubmenuRoot
						>
					{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</div>
