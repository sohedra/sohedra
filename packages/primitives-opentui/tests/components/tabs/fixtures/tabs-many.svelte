<!-- A dozen small tabs, as in a grid of cards. -->
<script lang="ts">
	import { Tabs } from "../../../../src/index.js";

	let { log: _log }: { log?: string[] } = $props();
</script>

{#each { length: 12 }, i (i)}
	<Tabs.Root>
		<Tabs.List>
			<Tabs.Tab value="Code"><text>Code</text></Tabs.Tab>
			<Tabs.Tab value="Diff"><text>Diff</text></Tabs.Tab>
			<Tabs.Indicator top={1} height={1} />
		</Tabs.List>
	</Tabs.Root>
{/each}
