<script lang="ts">
	import { Select, type SelectFilter } from "../../../../src/index.js";

	let { onFilter }: { log?: string[]; onFilter: (filter: SelectFilter) => void } = $props();
	// svelte-ignore state_referenced_locally
	onFilter(Select.useFilter({ locale: "en-US" }));
</script>
