<!--
  An open plain menu: with a trigger and a Delete item, or (`withInput`) a Menu.Input rendered
  without a Menu.FilterProvider.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { withInput = false }: { withInput?: boolean } = $props();
</script>

<Menu.Root open>
	{#if !withInput}
		<Menu.Trigger>Actions</Menu.Trigger>
	{/if}
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				{#if withInput}
					<Menu.Input />
				{:else}
					<Menu.Item>Delete</Menu.Item>
				{/if}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
