<!-- Tabs with a disabled middle tab, the props a test sets, and each change it logs. -->
<script lang="ts">
	import type { TabsRootChangeEventDetails, TabsTabValue } from "../../../../src/index.js";
	import { Tabs } from "../../../../src/index.js";

	let {
		value = $bindable(),
		changes = [],
		orientation,
		activateOnFocus,
		keepMounted,
	}: {
		value?: TabsTabValue;
		changes?: { value: TabsTabValue; details: TabsRootChangeEventDetails }[];
		orientation?: "horizontal" | "vertical";
		activateOnFocus?: boolean;
		keepMounted?: boolean;
	} = $props();
</script>

<Tabs.Root
	bind:value
	{orientation}
	flexDirection="column"
	onValueChange={(next, details) => changes.push({ value: next, details })}
>
	<Tabs.List {activateOnFocus} gap={1}>
		<Tabs.Tab value="one"><text>One</text></Tabs.Tab>
		<Tabs.Tab value="two" disabled={true}><text>Two</text></Tabs.Tab>
		<Tabs.Tab value="three"><text>Three</text></Tabs.Tab>
	</Tabs.List>
	<Tabs.Panel value="one" {keepMounted}><text>first panel</text></Tabs.Panel>
	<Tabs.Panel value="two" {keepMounted}><text>second panel</text></Tabs.Panel>
	<Tabs.Panel value="three" {keepMounted}><text>third panel</text></Tabs.Panel>
</Tabs.Root>
