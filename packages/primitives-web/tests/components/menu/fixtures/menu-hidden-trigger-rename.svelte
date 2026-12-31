<!--
  Two menus: "Other", and "Actions" whose "Rename" item asks for a rename that starts once the menu
  has closed, hiding the trigger and rendering an autofocused "Name" input before it.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let renaming = $state(false);
	let renameRequested = false;
</script>

<div>
	<Menu.Root>
		<Menu.Trigger>Other</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Item>Item</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
	{#if renaming}
		<!-- svelte-ignore a11y_autofocus -->
		<input aria-label="Name" autofocus />
	{/if}
	<Menu.Root
		onOpenChangeComplete={(open) => {
			if (!open && renameRequested) {
				renameRequested = false;
				renaming = true;
			}
		}}
	>
		<Menu.Trigger hidden={renaming}>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Item
						onclick={() => {
							renameRequested = true;
						}}
					>
						Rename
					</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</div>
