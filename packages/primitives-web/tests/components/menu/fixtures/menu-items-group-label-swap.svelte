<!--
  The "older label cleanup" test tree: an open menu with a Menu.Group holding an "Old"
  label (`id="old-label"`) unless `labels` is "new", and a "New" label (`id="new-label"`) unless
  `labels` is "old".
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { labels }: { labels: "old" | "both" | "new" } = $props();
</script>

<Menu.Root open>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Group>
					{#if labels !== "new"}
						<Menu.GroupLabel id="old-label">Old</Menu.GroupLabel>
					{/if}
					{#if labels !== "old"}
						<Menu.GroupLabel id="new-label">New</Menu.GroupLabel>
					{/if}
				</Menu.Group>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
