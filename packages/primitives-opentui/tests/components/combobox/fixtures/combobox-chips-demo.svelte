<!-- A combobox of several fruit with a chip for each, or of numbers in rows, and what happened. -->
<script lang="ts">
	import { Combobox, type ComboboxRootProps } from "../../../../src/index.js";

	let { log = [], ...root }: { log?: string[] } & ComboboxRootProps<string, true> = $props();

	const fruits = ["apple", "banana", "cherry"];
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Combobox.Root
		items={fruits}
		multiple
		onValueChange={(value, { reason }) => void log.push(`${value.join("+")}:${reason}`)}
		onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)}
		{...root}
	>
		<Combobox.InputGroup id="group" width={40}>
			<Combobox.Chips id="chips" flexDirection="row" gap={1}>
				<Combobox.Value>
					{#snippet children(value: unknown)}
						{#each value as string[] as fruit (fruit)}
							<Combobox.Chip id={`${fruit}-chip`} flexDirection="row">
								<text>{fruit}</text>
								<Combobox.ChipRemove id={`${fruit}-remove`}><text>x</text></Combobox.ChipRemove>
							</Combobox.Chip>
						{/each}
					{/snippet}
				</Combobox.Value>
				<Combobox.Input id="input" width={8} />
			</Combobox.Chips>
		</Combobox.InputGroup>
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup id="popup">
					<Combobox.List width={10}>
						<Combobox.Collection>
							{#snippet children(fruit: string)}
								<Combobox.Item value={fruit} id={fruit}><text>{fruit}</text></Combobox.Item>
							{/snippet}
						</Combobox.Collection>
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
</box>
