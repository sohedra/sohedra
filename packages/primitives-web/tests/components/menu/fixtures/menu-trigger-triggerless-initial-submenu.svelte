<!-- An initially open, triggerless menu whose "More" submenu is initially open too. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootChangeEventDetails } from "#lib/components/menu/menu-types.js";

	import Popup from "./menu-trigger-triggerless-popup.svelte";
	import Submenu from "./menu-trigger-triggerless-submenu.svelte";

	let {
		onOpenChange,
		onOpenChangeComplete,
	}: {
		onOpenChange: (open: boolean, details: MenuRootChangeEventDetails) => void;
		onOpenChangeComplete: (open: boolean) => void;
	} = $props();
</script>

<Menu.Root defaultOpen modal={false} {onOpenChange}>
	<Popup>
		<Submenu label="More" defaultOpen {onOpenChangeComplete}>
			<Menu.Item>Nested</Menu.Item>
		</Submenu>
	</Popup>
</Menu.Root>
