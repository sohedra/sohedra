<script lang="ts">
	import { Menu } from "../../../../src/index.js";

	let { log: _log, modal = true }: { log?: string[]; modal?: boolean } = $props();
</script>

<scrollbox id="page" width="100%" height="100%">
	{#each { length: 4 }, index (index)}<text>Note {index}</text>{/each}
	<Menu.Root {modal}>
		<Menu.Trigger id="trigger" width={8}><text>Sort</text></Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup id="popup">
					<Menu.Item><text>By name</text></Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
	{#each { length: 40 }, index (index)}<text>Note {index + 4}</text>{/each}
</scrollbox>
