<!--
  Tabs with a disabled middle tab, the props a test sets, and each change it logs. The active tab's
  label is upper case and the indicator holds the active tab's width, both from part state.
-->
<script lang="ts">
	import type { TabsRootChangeEventDetails, TabsTabValue } from "../../../../src/index.js";
	import { Tabs } from "../../../../src/index.js";
	import TabsIds from "./tabs-ids.svelte";

	let {
		value = $bindable(),
		changes = [],
		keepMounted,
		indicatorStyle,
		activateOnFocus,
		firstId,
		ids = false,
	}: {
		value?: TabsTabValue;
		changes?: { value: TabsTabValue; details: TabsRootChangeEventDetails }[];
		keepMounted?: boolean;
		indicatorStyle?: string;
		activateOnFocus?: boolean;
		firstId?: string;
		ids?: boolean;
	} = $props();
</script>

<Tabs.Root bind:value onValueChange={(next, details) => changes.push({ value: next, details })}>
	<Tabs.List data-testid="list" {activateOnFocus}>
		{#each [["one", "One"], ["two", "Two"], ["three", "Three"]] as [tab, label] (tab)}
			<Tabs.Tab
				data-testid={tab}
				id={tab === "one" ? firstId : undefined}
				value={tab}
				disabled={tab === "two"}
			>
				{#snippet children({ state })}
					<text>{state.active ? label!.toUpperCase() : label}</text>
				{/snippet}
			</Tabs.Tab>
		{/each}
		<Tabs.Indicator data-testid="indicator" style={indicatorStyle}>
			{#snippet children({ state })}
				<text>width {state.activeTabSize?.width ?? "none"}</text>
			{/snippet}
		</Tabs.Indicator>
	</Tabs.List>
	<Tabs.Panel data-testid="panel-one" value="one" {keepMounted}><text>first panel</text></Tabs.Panel
	>
	<Tabs.Panel data-testid="panel-two" value="two" {keepMounted}
		><text>second panel</text></Tabs.Panel
	>
	<Tabs.Panel data-testid="panel-three" value="three" {keepMounted}
		><text>third panel</text></Tabs.Panel
	>
	{#if ids}<TabsIds />{/if}
</Tabs.Root>
