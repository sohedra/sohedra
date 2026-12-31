<script lang="ts">
	import { Menu } from "../../../../src/index.js";

	let { open = $bindable(false), log = [] }: { open?: boolean; log?: string[] } = $props();

	$effect(() => {
		if (open) {
			open = false;
		}
	});
</script>

<Menu.Root bind:open onOpenChangeComplete={(next) => void log.push(`complete:${next}`)}>
	<Menu.Trigger id="trigger"><text>Edit</text></Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup id="popup">
				<Menu.Item><text>Copy</text></Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
