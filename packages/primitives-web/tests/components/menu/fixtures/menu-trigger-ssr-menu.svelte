<!--
  The menu the server-render tests render on the server and hydrate in the browser: a trigger
  and a portalled popup with two items.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { defaultOpen = false }: { defaultOpen?: boolean } = $props();
</script>

<Menu.Root {defaultOpen}>
	<Menu.Trigger data-testid="trigger">Toggle</Menu.Trigger>
	<Menu.Portal data-testid="portal">
		<Menu.Positioner data-testid="positioner">
			<Menu.Popup data-testid="popup">
				<Menu.Item>One</Menu.Item>
				<Menu.Item>Two</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
