<!--
  The tabs around a part of theirs: in the root, in the list with `in: "list"`, or beside a tab there
  with `in: "tab-list"`.
-->
<script lang="ts">
	import { Tabs } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const { in: place, ...root } = $derived(stateProps);
</script>

<Tabs.Root {...root}>
	{#if place === "list" || place === "tab-list"}
		<Tabs.List data-testid="list">
			{#if place === "tab-list"}<Tabs.Tab value="one" data-testid="tab" />{/if}
			{@render part()}
		</Tabs.List>
	{:else}
		{@render part()}
	{/if}
</Tabs.Root>
