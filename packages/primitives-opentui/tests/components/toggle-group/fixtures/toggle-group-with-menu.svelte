<!-- Vertical toggles and tabs, one of each of which opens a menu with the arrow they go along. -->
<script lang="ts">
	import { Menu, Tabs, Toggle, ToggleGroup } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

{#snippet menu(id: string, props: object)}
	<Menu.Root onOpenChange={(open) => void log.push(`${id}:${open}`)}>
		<Menu.Trigger {...props} {id}><text>{id}</text></Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Item id="{id} item"><text>{id} item</text></Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

<ToggleGroup orientation="vertical">
	<Toggle value="align">
		{#snippet render({ props })}{@render menu("align", props)}{/snippet}
	</Toggle>
	<Toggle id="bold" value="bold"><text>bold</text></Toggle>
</ToggleGroup>
<Tabs.Root orientation="vertical" defaultValue="file">
	<Tabs.List>
		<Tabs.Tab value="file">
			{#snippet render({ props })}{@render menu("file", props)}{/snippet}
		</Tabs.Tab>
		<Tabs.Tab id="edit" value="edit"><text>edit</text></Tabs.Tab>
	</Tabs.List>
</Tabs.Root>
