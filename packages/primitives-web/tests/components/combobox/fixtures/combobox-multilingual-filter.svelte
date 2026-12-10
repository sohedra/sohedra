<!--
  The `MultilingualFilterCombobox`: movie items whose value is the App's own state
  (`onValueChange={setValue}`), labelled by their English title and filtered by
  `Combobox.useFilter({ value }).contains` over the English and romaji titles.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	type Movie = { id: number; english: string; romaji: string };

	const movies: Movie[] = [
		{ id: 1, english: "Spirited Away", romaji: "Sen to Chihiro no Kamikakushi" },
		{ id: 2, english: "My Neighbor Totoro", romaji: "Tonari no Totoro" },
		{ id: 3, english: "Princess Mononoke", romaji: "Mononoke Hime" },
	];

	const stringifyMovie = (movie: Movie | null) => (movie ? `${movie.english} ${movie.romaji}` : "");

	let value: Movie | null = $state(null);
	const { contains } = $derived(Combobox.useFilter({ value }));

	// Reads `contains` when the root filters, so the root filters again when it changes.
	function filter(item: Movie | null, query: string) {
		if (!item) {
			return false;
		}
		return contains(item, query, stringifyMovie);
	}
</script>

<Combobox.Root
	items={movies}
	bind:value
	{filter}
	itemToStringLabel={(movie: Movie | null) => movie?.english ?? ""}
>
	<Combobox.Input data-testid="input" />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Collection>
						{#snippet children(movie: Movie)}
							<Combobox.Item value={movie}>{movie.english}</Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
