<script lang="ts">
	import { Combobox } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<box id="page" width="100%" height="100%">
	<Combobox.Root
		multiple
		defaultValue={["Apple", "Banana"]}
		onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)}
	>
		<Combobox.InputGroup id="group" width={40}>
			<Combobox.Chips id="chips">
				<scrollbox id="scroller" height={4}>
					{#each ["Apple", "Banana"] as name (name)}
						<Combobox.Chip id={`chip ${name}`} width={8}><text>{name}</text></Combobox.Chip>
					{/each}
				</scrollbox>
			</Combobox.Chips>
			<Combobox.Input id="input" width={10} />
		</Combobox.InputGroup>
	</Combobox.Root>
</box>
