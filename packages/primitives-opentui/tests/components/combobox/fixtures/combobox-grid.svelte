<!-- A combobox of the numbers 1 to 6 in rows of three, and what was taken. -->
<script lang="ts">
	import { Combobox } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();

	const rows = [
		[1, 2, 3],
		[4, 5, 6],
	];
</script>

<box width="100%" height="100%">
	<Combobox.Root grid onValueChange={(value) => void log.push(`${value}`)}>
		<Combobox.Input id="input" width={10} />
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.List width={12}>
						{#each rows as row, index (index)}
							<Combobox.Row gap={1}>
								{#each row as number (number)}
									<Combobox.Item value={number}><text>{number}</text></Combobox.Item>
								{/each}
							</Combobox.Row>
						{/each}
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
</box>
