<!-- The "touch scroll lock" tree: a modal menu whose positioner has a given width, its Portal kept mounted while closed when `keepMounted`. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { width, keepMounted = false }: { width: string; keepMounted?: boolean } = $props();
</script>

<Menu.Root modal>
	<Menu.Trigger>Open</Menu.Trigger>
	<Menu.Portal {keepMounted}>
		<Menu.Positioner data-testid="positioner" style="width: {width}">
			<Menu.Popup>
				<Menu.Item>1</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
