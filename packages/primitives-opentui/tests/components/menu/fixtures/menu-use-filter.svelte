<script lang="ts">
	import { Menu, type MenuFilter } from "../../../../src/index.js";

	let { onFilter }: { log?: string[]; onFilter: (filter: MenuFilter) => void } = $props();
	// svelte-ignore state_referenced_locally
	onFilter(Menu.useFilter({ locale: "en-US" }));
</script>
