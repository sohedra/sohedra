<!--
	Two tabs (values 0 and 1) under a Tabs.Root with `value`, each rendered through a snippet that
	reports the tab's state to `onState` on every render, which the demo's tabs don't.
-->
<script lang="ts">
	import { Tabs } from "#lib/components/tabs/index.js";
	import type { TabsTabState } from "#lib/components/tabs/tabs-types.js";

	let {
		value,
		onState,
	}: { value: number; onState: (state: TabsTabState & { value: number }) => void } = $props();
</script>

<Tabs.Root bind:value={() => value, () => {}}>
	<Tabs.List>
		{#each [0, 1] as tabValue (tabValue)}
			<Tabs.Tab value={tabValue}>
				{#snippet render({ props, state, children })}
					{onState({ value: tabValue, ...state })}
					<button {...props}>{@render children?.()}</button>
				{/snippet}
				Tab {tabValue}
			</Tabs.Tab>
		{/each}
	</Tabs.List>
</Tabs.Root>
