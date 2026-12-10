<!-- An initially open, triggerless menu with two sibling submenus, "First" and "Second". -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuRootChangeEventDetails,
		MenuSubmenuRootChangeEventDetails,
	} from "#lib/components/menu/menu-types.js";

	import Popup from "./menu-trigger-triggerless-popup.svelte";
	import Submenu from "./menu-trigger-triggerless-submenu.svelte";

	let {
		openOnHover,
		onOpenChange,
		onFirstOpenChange,
	}: {
		openOnHover: boolean;
		onOpenChange: (open: boolean, details: MenuRootChangeEventDetails) => void;
		onFirstOpenChange: (open: boolean, details: MenuSubmenuRootChangeEventDetails) => void;
	} = $props();
</script>

<Menu.Root defaultOpen modal={false} {onOpenChange}>
	<Popup>
		<Submenu label="First" onOpenChange={onFirstOpenChange} {openOnHover}>
			<Menu.Item>First item</Menu.Item>
		</Submenu>
		<Submenu label="Second" {openOnHover}>
			<Menu.Item>Second item</Menu.Item>
		</Submenu>
	</Popup>
</Menu.Root>
