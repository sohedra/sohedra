<script lang="ts">
	import { Menu, Toolbar } from "../../../../src/index.js";

	let { disabled = false }: { log?: string[]; disabled?: boolean } = $props();
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Toolbar.Root gap={1}>
		<Toolbar.Button id="bold"><text>Bold</text></Toolbar.Button>
		<Menu.Root>
			<Toolbar.Button {disabled}>
				{#snippet render({ props })}
					<Menu.Trigger {...props} id="trigger"><text>Align</text></Menu.Trigger>
				{/snippet}
			</Toolbar.Button>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup id="popup">
						{#each ["Left", "Center", "Right"] as name (name)}
							<Menu.Item id={`item ${name}`}><text>{name}</text></Menu.Item>
						{/each}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
		<Toolbar.Button id="link"><text>Link</text></Toolbar.Button>
	</Toolbar.Root>
</box>
