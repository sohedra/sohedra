<!--
  The MenuPositioner `prop: keepMounted` trees: a non-modal menu with a "Toggle" trigger and
  two items in a Portal whose `keepMounted` the test sets.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { keepMounted }: { keepMounted: boolean } = $props();
</script>

<Menu.Root modal={false}>
	<Menu.Trigger>Toggle</Menu.Trigger>
	<Menu.Portal {keepMounted}>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item>1</Menu.Item>
				<Menu.Item>2</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
