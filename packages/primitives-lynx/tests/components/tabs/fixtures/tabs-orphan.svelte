<script lang="ts">
	import type { Component } from "svelte";

	import { Tabs } from "../../../../src/index.js";

	let { part, isInRoot = false }: { part: Exclude<keyof typeof Tabs, "Root">; isInRoot?: boolean } =
		$props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Tabs[part] as unknown as Component<{ value: string }>);
</script>

{#if isInRoot}
	<Tabs.Root><Part value="home" /></Tabs.Root>
{:else}
	<Part value="home" />
{/if}
