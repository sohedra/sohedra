<!-- A menu whose items the app adds, takes away and puts in another order while it is open. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { names, log = [] }: { names: string[]; log?: string[] } = $props();
</script>

<Menu.Root>
	<Menu.Trigger>Open</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				{#each names as name (name)}
					<Menu.Item onclick={() => void log.push(name)}>{name}</Menu.Item>
				{/each}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
