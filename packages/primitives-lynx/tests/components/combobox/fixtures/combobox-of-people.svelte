<script lang="ts" module>
	export interface Person {
		readonly id: number;
		readonly name: string;
	}
</script>

<script lang="ts">
	import { Combobox, keepPage } from "../../../../src/index.js";
	import ComboboxCount from "./combobox-count.svelte";

	let {
		log = [],
		defaultValue = null,
		filtersItself = false,
	}: {
		log?: string[];
		defaultValue?: number | null;
		/** Whether the app filters the people itself. */
		filtersItself?: boolean;
	} = $props();

	const PEOPLE: readonly Person[] = [
		{ id: 1, name: "Ada Lovelace" },
		{ id: 2, name: "Grace Hopper" },
		{ id: 3, name: "Alan Turing" },
	];
	const people = Combobox.createItems(PEOPLE, {
		getValue: (person) => person.id,
		getLabel: (person) => person.name,
	});

	let value: number | null = $state(null);
	let text = $state("");
	$effect.pre(() => {
		value = defaultValue;
		text = PEOPLE.find(({ id }) => id === defaultValue)?.name ?? "";
	});
	const nameOf = (item: unknown) =>
		typeof item === "number"
			? (PEOPLE.find(({ id }) => id === item)?.name ?? "")
			: (item as Person).name;
	const filter = $derived(Combobox.useFilter({ value }));
	const found = $derived(PEOPLE.filter((person) => filter.contains(person, text, nameOf)));
</script>

{#snippet parts()}
	<Combobox.Input data-testid="input" />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup data-testid="popup">
				<ComboboxCount />
				<Combobox.List>
					<Combobox.Collection>
						{#snippet children(person: Person)}
							<Combobox.Item class="item" value={person.id} data-testid={person.name}>
								<text>{person.name}</text>
							</Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	{#if filtersItself}
		<Combobox.Root items={people} filteredItems={found} bind:value bind:inputValue={text}>
			{@render parts()}
		</Combobox.Root>
	{:else}
		<Combobox.Root
			items={people}
			{defaultValue}
			onValueChange={(value) => void log.push(JSON.stringify(value))}
		>
			{@render parts()}
		</Combobox.Root>
	{/if}
</scroll-view>
