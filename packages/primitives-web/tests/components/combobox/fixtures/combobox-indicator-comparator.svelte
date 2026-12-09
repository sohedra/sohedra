<!-- An inline combobox valued "apple" whose comparator returns undefined for a non-match, as a JavaScript comparator can; each item holds an indicator. -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	// A JavaScript comparator can return undefined for a non-match; the type says boolean.
	const isItemEqualToValue = ((item: string, value: string) =>
		item === value ? true : undefined) as unknown as (item: string, value: string) => boolean;
</script>

<Combobox.Root value="apple" {isItemEqualToValue}>
	<Combobox.List>
		<Combobox.Item value="apple"
			>Apple<Combobox.ItemIndicator data-testid="selected" /></Combobox.Item
		>
		<Combobox.Item value="banana"
			>Banana<Combobox.ItemIndicator data-testid="unselected" /></Combobox.Item
		>
	</Combobox.List>
</Combobox.Root>
