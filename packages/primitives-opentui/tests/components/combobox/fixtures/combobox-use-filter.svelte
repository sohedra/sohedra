<script lang="ts" module>
	import { Combobox, type ComboboxFilterOptions } from "../../../../src/index.js";
</script>

<script lang="ts">
	import Count from "./combobox-count.svelte";

	let {
		how,
		value = $bindable(null),
		options = {},
	}: {
		log?: string[];
		/** What of `Combobox.useFilter` the app filters with. */
		how: "contains" | "startsWith" | "endsWith";
		value?: string | null;
		options?: ComboboxFilterOptions;
	} = $props();

	const filter = $derived(Combobox.useFilter({ value, ...options }));
</script>

<Combobox.Root bind:value items={["Ankara", "Lausanne"]} filter={filter[how]}>
	<Combobox.Input id="input" width={12} />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup id="popup">
				<Count />
				<Combobox.List id="list" width={12}>
					<Combobox.Collection>
						{#snippet children(city: string)}
							<Combobox.Item value={city}><text>{city}</text></Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
