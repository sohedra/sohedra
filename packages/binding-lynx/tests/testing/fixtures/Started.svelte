<script lang="ts">
	import { onMount } from "svelte";

	let { log }: { log: (what: string) => void } = $props();

	// svelte-ignore state_referenced_locally
	log("started");
	onMount(() => log("mounted"));
</script>

<text>Started</text>
