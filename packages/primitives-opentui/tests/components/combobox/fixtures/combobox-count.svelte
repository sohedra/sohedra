<script lang="ts">
	import { Combobox } from "../../../../src/index.js";

	const items = Combobox.useFilteredItems<string>();
</script>

<Combobox.Status id="count"><text>{items.current.length} cities</text></Combobox.Status>
