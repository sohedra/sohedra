<!--
	A controlled Tabs.Root whose parent commits each change a microtask later (the demo commits at
	once), reporting each request to `onValueChange`; the middle of three tabs is disabled.
-->
<script lang="ts">
	import { Tabs } from "#lib/components/tabs/index.js";

	let {
		activateOnFocus,
		onValueChange,
	}: { activateOnFocus: boolean; onValueChange: (value: unknown) => void } = $props();

	let value: unknown = $state(0);
</script>

<Tabs.Root
	bind:value={() => value, () => {}}
	onValueChange={(next) => {
		onValueChange(next);
		void Promise.resolve().then(() => (value = next));
	}}
>
	<Tabs.List {activateOnFocus}>
		<Tabs.Tab value={0}>First</Tabs.Tab>
		<Tabs.Tab value={1} disabled>Disabled</Tabs.Tab>
		<Tabs.Tab value={2}>Third</Tabs.Tab>
	</Tabs.List>
</Tabs.Root>
