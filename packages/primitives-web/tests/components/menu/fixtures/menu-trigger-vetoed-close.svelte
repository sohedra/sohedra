<!--
  The "controlled close is vetoed" tree: a Menu.Root with a handle whose parent accepts
  only opens. the rule: `open={open}` alone doesn't hold the menu open, so the close is refused with
  `cancel()`. An "Outside" button follows the menu.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuHandle } from "#lib/components/menu/menu-types.js";

	let { handle }: { handle: MenuHandle } = $props();

	let open = $state(false);
</script>

<Menu.Root
	{handle}
	{open}
	onOpenChange={(nextOpen, details) => {
		if (nextOpen) {
			open = true;
		} else {
			details.cancel();
		}
	}}
>
	<Menu.Trigger>Actions</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item>Item</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
<button type="button">Outside</button>
