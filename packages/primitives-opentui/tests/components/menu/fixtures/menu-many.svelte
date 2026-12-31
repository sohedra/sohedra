<script lang="ts">
	import { Menu } from "../../../../src/index.js";

	let { count }: { log?: string[]; count: number } = $props();
</script>

<box flexDirection="column">
	{#each { length: count }, index (index)}
		<Menu.Root>
			<Menu.Trigger id={`trigger ${index}`} openOnHover><text>Menu {index}</text></Menu.Trigger>
			<Menu.Portal keepMounted>
				<Menu.Positioner>
					<Menu.Popup id={`popup ${index}`}>
						<Menu.Item><text>Copy</text></Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	{/each}
</box>
