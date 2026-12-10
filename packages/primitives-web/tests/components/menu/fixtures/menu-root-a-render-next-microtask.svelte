<!-- The `RenderNextMicrotask`: renders its children a microtask after it mounts. -->
<script lang="ts">
	import { flushSync, type Snippet } from "svelte";

	let { children }: { children: Snippet } = $props();

	let ready = $state(false);

	$effect(() => {
		queueMicrotask(() => flushSync(() => (ready = true)));
	});
</script>

{#if ready}{@render children()}{/if}
