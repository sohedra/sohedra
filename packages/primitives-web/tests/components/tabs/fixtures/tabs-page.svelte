<!-- Tabs as a page renders them, for the axe checks: three tabs (the last disabled), an indicator
	and a panel each. -->
<script lang="ts">
	import { Tabs } from "#lib/components/tabs/index.js";

	let {
		value = "overview",
		keepMounted = false,
		orientation = "horizontal",
	}: { value?: string; keepMounted?: boolean; orientation?: "horizontal" | "vertical" } = $props();
</script>

<Tabs.Root defaultValue={value} {orientation}>
	<Tabs.List aria-label="Project">
		<Tabs.Tab value="overview">Overview</Tabs.Tab>
		<Tabs.Tab value="activity">Activity</Tabs.Tab>
		<Tabs.Tab value="settings" disabled>Settings</Tabs.Tab>
		<Tabs.Indicator />
	</Tabs.List>
	<Tabs.Panel value="overview" {keepMounted}>Overview content</Tabs.Panel>
	<Tabs.Panel value="activity" {keepMounted}>Activity content</Tabs.Panel>
	<Tabs.Panel value="settings" {keepMounted}>Settings content</Tabs.Panel>
</Tabs.Root>
