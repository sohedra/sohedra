<script lang="ts">
	import { onMount } from "svelte";

	let { log }: { log: string[] } = $props();
	onMount(() => log.push("onMount"));
	$effect(() => {
		log.push("effect");
	});
</script>

<view></view>
