<script lang="ts">
	import { getContext, onMount, setContext } from "svelte";

	setContext("theme", "dark");
	const theme = getContext<string>("theme");
	onMount(() => {});
</script>

<text>{theme}</text>
