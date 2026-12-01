<!--
	A `<svelte:boundary>` with a `pending` snippet outside a Tabs.Root (`defaultValue` "a",
	`onValueChange`) whose panel B awaits `promise`: async mode only, so not the demo.
-->
<script lang="ts">
	import { Tabs } from "#lib/components/tabs/index.js";

	let {
		promise,
		onValueChange,
	}: { promise: Promise<string>; onValueChange: Tabs.Root.Props["onValueChange"] } = $props();
</script>

<svelte:boundary>
	<Tabs.Root defaultValue="a" {onValueChange}>
		<Tabs.List>
			<Tabs.Tab value="a">Tab A</Tabs.Tab>
			<Tabs.Tab value="b">Tab B</Tabs.Tab>
		</Tabs.List>
		<Tabs.Panel value="a">Panel A</Tabs.Panel>
		<Tabs.Panel value="b">
			<div>{await promise}</div>
		</Tabs.Panel>
	</Tabs.Root>
	{#snippet pending()}<div>Loading…</div>{/snippet}
</svelte:boundary>
