<script lang="ts">
	import {
		Autocomplete,
		Combobox,
		DirectionProvider,
		type TextDirection,
	} from "../../../../src/index.js";

	let {
		log = [],
		direction = "ltr",
		isAutocomplete = false,
		rows = [
			["1", "2", "3"],
			["4", "5", "6"],
		],
	}: {
		log?: string[];
		direction?: TextDirection;
		/** Whether the root is Autocomplete's. */
		isAutocomplete?: boolean;
		rows?: string[][];
	} = $props();
	// What the test hands over is the same for both.
	const Root = $derived(
		(isAutocomplete ? Autocomplete.Root : Combobox.Root) as typeof Combobox.Root,
	);
</script>

<DirectionProvider {direction}>
	<Root grid onValueChange={(value: unknown) => void log.push(`${value as string}`)}>
		<Combobox.Input id="input" width={10} />
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup id="popup">
					<Combobox.List id="list" width={12}>
						{#each rows as row, index (index)}
							<Combobox.Row id={`row ${index}`} gap={1}>
								{#each row as number (number)}
									<Combobox.Item id={`item ${number}`} value={number}>
										{#snippet children({ state })}
											<text>{state.highlighted ? `[${number}]` : number}</text>
										{/snippet}
									</Combobox.Item>
								{/each}
							</Combobox.Row>
						{/each}
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Root>
</DirectionProvider>
