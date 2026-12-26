<!--
  Tabs with a disabled middle tab, the props a test sets, and each change it logs. With `marks`,
  the active tab's label is upper case and an indicator underlines it, both from part state.
-->
<script lang="ts">
	import type { TabsRootChangeEventDetails, TabsTabValue } from "../../../../src/index.js";
	import { Tabs } from "../../../../src/index.js";
	import TabsIds from "./tabs-ids.svelte";

	let {
		value = $bindable(),
		changes = [],
		orientation,
		activateOnFocus,
		keepMounted,
		marks = false,
		bordered = false,
		firstId,
		ids = false,
	}: {
		value?: TabsTabValue;
		changes?: { value: TabsTabValue; details: TabsRootChangeEventDetails }[];
		orientation?: "horizontal" | "vertical";
		activateOnFocus?: boolean;
		keepMounted?: boolean;
		marks?: boolean;
		bordered?: boolean;
		firstId?: string;
		ids?: boolean;
	} = $props();
</script>

<Tabs.Root
	bind:value
	{orientation}
	flexDirection="column"
	onValueChange={(next, details) => changes.push({ value: next, details })}
>
	<Tabs.List
		{activateOnFocus}
		gap={1}
		{...marks ? { height: 2 } : {}}
		{...bordered ? { border: true, height: 4, paddingLeft: 2 } : {}}
	>
		{#each [["one", "One"], ["two", "Two"], ["three", "Three"]] as [tab, label] (tab)}
			<Tabs.Tab id={tab === "one" ? firstId : undefined} value={tab} disabled={tab === "two"}>
				{#snippet children({ state })}
					<text>{marks && state.active ? label!.toUpperCase() : label}</text>
				{/snippet}
			</Tabs.Tab>
		{/each}
		{#if marks}
			<Tabs.Indicator top={1} height={1}>
				{#snippet children({ state })}
					<text>{"^".repeat(state.activeTabSize?.width ?? 0)}</text>
				{/snippet}
			</Tabs.Indicator>
		{/if}
	</Tabs.List>
	<Tabs.Panel value="one" {keepMounted}><text>first panel</text></Tabs.Panel>
	<Tabs.Panel value="two" {keepMounted}><text>second panel</text></Tabs.Panel>
	<Tabs.Panel value="three" {keepMounted}><text>third panel</text></Tabs.Panel>
	{#if ids}<TabsIds />{/if}
</Tabs.Root>
