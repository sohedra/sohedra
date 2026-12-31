<!--
  An app with a button, tabs, a hidden button, a disabled one, an input and a last button that keeps
  Tab when `keeps` says so.
-->
<script lang="ts">
	import { Switch, Tabs } from "../../../../src/index.js";

	let { keeps = false }: { keeps?: boolean } = $props();
</script>

<box width="100%" height="100%">
	<Switch.Root id="first"><text>first</text></Switch.Root>
	<Tabs.Root defaultValue="b">
		<Tabs.List>
			{#each ["a", "b", "c"] as tab (tab)}
				<Tabs.Tab id={tab} value={tab}><text>{tab}</text></Tabs.Tab>
			{/each}
		</Tabs.List>
	</Tabs.Root>
	<box visible={false}>
		<Switch.Root id="hidden"><text>hidden</text></Switch.Root>
	</box>
	<Switch.Root id="disabled" disabled><text>disabled</text></Switch.Root>
	<input id="field" />
	<Switch.Root
		id="last"
		onKeyDown={(key) => {
			if (keeps && key.name === "tab") key.preventDefault();
		}}
	>
		<text>last</text>
	</Switch.Root>
</box>
