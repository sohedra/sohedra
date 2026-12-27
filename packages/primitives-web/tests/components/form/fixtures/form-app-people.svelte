<!-- An app's own people picker: a combobox whose chosen people are chips before its input. -->
<script lang="ts">
	import type { ComboboxRootProps } from "#lib/components/combobox/combobox-types.js";
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		people,
		value = $bindable(),
		...root
	}: ComboboxRootProps<string, true> & { people: string[] } = $props();
</script>

<Combobox.Root multiple items={people} bind:value {...root}>
	<Combobox.Chips class="chips">
		<Combobox.Value>
			{#snippet children(chosen)}
				{#each chosen as string[] as person (person)}
					<Combobox.Chip class="chip">
						{person}
						<Combobox.ChipRemove aria-label="Remove {person}">×</Combobox.ChipRemove>
					</Combobox.Chip>
				{/each}
			{/snippet}
		</Combobox.Value>
		<Combobox.Input placeholder="Add people" />
	</Combobox.Chips>
	<Combobox.Portal>
		<Combobox.Positioner sideOffset={4}>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Collection>
						{#snippet children(person: string)}
							<Combobox.Item value={person}>{person}</Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>

<style>
	:global(.chips) {
		display: flex;
		gap: 4px;
		padding: 6px;
		border: 1px solid #ccc;
		border-radius: 10px;
	}
	:global(.chip) {
		padding: 2px 8px;
		border-radius: 99px;
		background: #e8e8ff;
	}
</style>
