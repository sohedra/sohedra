<!-- A combobox of several fruit with a chip for each, or of numbers in rows, and what happened. A
     phone draws what a tap changed before the elements around hear it, as `flushSync` does here. -->
<script lang="ts">
	import { flushSync } from "svelte";

	import { Combobox, type ComboboxRootProps } from "../../../../src/index.js";

	let { log = [], ...root }: { log?: string[] } & ComboboxRootProps<string, true> = $props();

	const fruits = ["apple", "banana", "cherry"];
</script>

<view>
	<Combobox.Root
		items={fruits}
		multiple
		onValueChange={(value, { reason }) => void log.push(`${value.join("+")}:${reason}`)}
		onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)}
		{...root}
	>
		<Combobox.InputGroup data-testid="group">
			<Combobox.Chips data-testid="chips">
				<Combobox.Value>
					{#snippet children(value: unknown)}
						{#each value as string[] as fruit (fruit)}
							<Combobox.Chip data-testid={`${fruit}-chip`} ontap={() => flushSync()}>
								<text>{fruit}</text>
								<Combobox.ChipRemove data-testid={`${fruit}-remove`}
									><text>x</text></Combobox.ChipRemove
								>
							</Combobox.Chip>
						{/each}
					{/snippet}
				</Combobox.Value>
				<Combobox.Input data-testid="input" />
			</Combobox.Chips>
		</Combobox.InputGroup>
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup data-testid="popup">
					<Combobox.List>
						<Combobox.Collection>
							{#snippet children(fruit: string)}
								<Combobox.Item value={fruit} data-testid={fruit}><text>{fruit}</text></Combobox.Item
								>
							{/snippet}
						</Combobox.Collection>
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
</view>
