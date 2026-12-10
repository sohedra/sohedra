<!-- MenuRoot.test.tsx's `DynamicMenu`: three items filter out shortly after opening. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let itemsFiltered = $state(false);
</script>

<Menu.Root
	onOpenChange={(newOpen) => {
		if (newOpen) {
			setTimeout(() => {
				itemsFiltered = true;
			}, 0);
		}
	}}
	onOpenChangeComplete={(newOpen) => {
		if (!newOpen) {
			itemsFiltered = false;
		}
	}}
>
	<Menu.Trigger>Toggle</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item>Add to Library</Menu.Item>
				{#if !itemsFiltered}
					<Menu.Item>Add to Playlist</Menu.Item>
					<Menu.Item>Play Next</Menu.Item>
					<Menu.Item>Play Last</Menu.Item>
				{/if}
				<Menu.Item>Favorite</Menu.Item>
				<Menu.Item>Share</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
