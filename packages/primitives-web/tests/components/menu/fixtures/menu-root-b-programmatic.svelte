<!--
  The "returns focus to the opener when a menu is opened programmatically" tree: a button
  opens a controlled menu (`bind:open`) whose `triggerId` names its trigger.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let open = $state(false);
</script>

<button type="button" onclick={() => (open = true)}>Open menu programmatically</button>
<Menu.Root bind:open triggerId="menu-trigger">
	<Menu.Trigger id="menu-trigger">Menu trigger</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item>Close menu</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
