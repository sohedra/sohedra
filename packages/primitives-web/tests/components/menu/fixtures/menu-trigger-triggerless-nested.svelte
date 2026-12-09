<!--
  An initially open, triggerless, non-modal menu with a "More" submenu holding a "Leaf" item, in
  a text direction.
-->
<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootChangeEventDetails } from "#lib/components/menu/menu-types.js";

	import Popup from "./menu-trigger-triggerless-popup.svelte";
	import Submenu from "./menu-trigger-triggerless-submenu.svelte";

	let {
		direction,
		keepMounted,
		onOpenChange,
	}: {
		direction: "ltr" | "rtl";
		keepMounted: boolean;
		onOpenChange: (open: boolean, details: MenuRootChangeEventDetails) => void;
	} = $props();
</script>

<DirectionProvider {direction}>
	<Menu.Root defaultOpen modal={false} {onOpenChange}>
		<Popup {keepMounted}>
			<Submenu label="More">
				<Menu.Item>Leaf</Menu.Item>
			</Submenu>
		</Popup>
	</Menu.Root>
</DirectionProvider>
