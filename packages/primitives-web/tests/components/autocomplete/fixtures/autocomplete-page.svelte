<!-- An autocomplete as a page renders it: a labelled search input in a form, its clear button, and a popup of grouped suggestions with an empty message. `mode` sets the autocomplete's mode. -->
<script lang="ts">
	import { Autocomplete } from "#lib/components/autocomplete/index.js";

	let {
		mode = "list",
		defaultValue = "",
	}: { mode?: "list" | "both" | "inline" | "none"; defaultValue?: string } = $props();

	const groups = [
		{ value: "Fruits", items: ["Apple", "Banana", "Cherry"] },
		{ value: "Vegetables", items: ["Carrot", "Leek"] },
	];
</script>

<main>
	<h1>Search</h1>
	<form>
		<Autocomplete.Root items={groups} name="search" {mode} {defaultValue}>
			<label for="search-input">Produce</label>
			<Autocomplete.InputGroup>
				<Autocomplete.Input id="search-input" />
				<Autocomplete.Clear aria-label="Clear">×</Autocomplete.Clear>
			</Autocomplete.InputGroup>
			<Autocomplete.Portal>
				<Autocomplete.Positioner>
					<Autocomplete.Popup>
						<Autocomplete.Empty>No produce found.</Autocomplete.Empty>
						<Autocomplete.List>
							<Autocomplete.Collection>
								{#snippet children(group: { value: string; items: string[] })}
									<Autocomplete.Group items={group.items}>
										<Autocomplete.GroupLabel>{group.value}</Autocomplete.GroupLabel>
										<Autocomplete.Collection>
											{#snippet children(item: string)}
												<Autocomplete.Item value={item}>{item}</Autocomplete.Item>
											{/snippet}
										</Autocomplete.Collection>
									</Autocomplete.Group>
								{/snippet}
							</Autocomplete.Collection>
						</Autocomplete.List>
					</Autocomplete.Popup>
				</Autocomplete.Positioner>
			</Autocomplete.Portal>
		</Autocomplete.Root>
	</form>
</main>
