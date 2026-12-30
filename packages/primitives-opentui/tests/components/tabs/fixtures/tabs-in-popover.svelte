<!-- A popover with tabs, one of whose panels has tabs of its own. -->
<script lang="ts">
	import { Popover, Tabs } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

{#snippet tabs(id: string, names: string[])}
	<Tabs.List id={`${id} list`} gap={1}>
		{#each names as name (name)}
			<Tabs.Tab id={name} value={name}><text>{name}</text></Tabs.Tab>
		{/each}
	</Tabs.List>
{/snippet}

<Popover.Root onOpenChange={(open) => void log.push(`popover:${open}`)}>
	<Popover.Trigger id="settings"><text>Settings</text></Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup id="popup">
				<Tabs.Root defaultValue="Colors" onValueChange={(value) => void log.push(`outer:${value}`)}>
					{@render tabs("outer", ["Keys", "Colors"])}
					<Tabs.Panel value="Keys"><text>No keys</text></Tabs.Panel>
					<Tabs.Panel value="Colors">
						<Tabs.Root
							defaultValue="Dark"
							onValueChange={(value) => void log.push(`inner:${value}`)}
						>
							{@render tabs("inner", ["Dark", "Light"])}
							<Tabs.Panel value="Dark"><text>Black</text></Tabs.Panel>
							<Tabs.Panel value="Light"><text>White</text></Tabs.Panel>
						</Tabs.Root>
					</Tabs.Panel>
				</Tabs.Root>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
