<!-- The MenuPopup `prop: finalFocus` tree: an "Open" trigger and a "Close" item. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuPopupProps } from "#lib/components/menu/menu-types.js";

	let { finalFocus }: { finalFocus: MenuPopupProps["finalFocus"] } = $props();
</script>

<Menu.Root>
	<Menu.Trigger>Open</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup {finalFocus}>
				<Menu.Item>Close</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
