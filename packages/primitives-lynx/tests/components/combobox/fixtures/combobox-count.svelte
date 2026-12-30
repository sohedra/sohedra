<script lang="ts">
	import { Combobox } from "../../../../src/index.js";

	const people = Combobox.useFilteredItems();
</script>

<text data-testid="count">{people.current.length} people</text>
