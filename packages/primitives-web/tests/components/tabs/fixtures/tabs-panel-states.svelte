<!--
	Panels that report each state they render with to `onPanelState(value, state)`, which the
	demo can't: `value` set is a value that declines changes; `indicator` adds an Indicator.
-->
<script lang="ts" module>
	export type ValueSpec = { key?: string; value: unknown; props?: Record<string, unknown> };
</script>

<script lang="ts">
	import { Tabs } from "#lib/components/tabs/index.js";
	import type { TabsPanelState } from "#lib/components/tabs/tabs-types.js";

	let {
		root = {},
		value,
		tabs = [],
		panels = [],
		indicator = false,
		onPanelState,
	}: {
		root?: Record<string, unknown>;
		value?: unknown;
		tabs?: ValueSpec[];
		panels?: ValueSpec[];
		indicator?: boolean;
		onPanelState?: (value: unknown, state: TabsPanelState) => void;
	} = $props();

	const report = (panelValue: unknown, state: TabsPanelState) => {
		onPanelState?.(panelValue, state);
		return "";
	};
</script>

{#snippet content()}
	<Tabs.List>
		{#each tabs as spec, index (spec.key ?? index)}
			<Tabs.Tab value={spec.value} {...spec.props} />
		{/each}
		{#if indicator}
			<Tabs.Indicator data-testid="indicator" />
		{/if}
	</Tabs.List>
	{#each panels as spec, index (spec.key ?? index)}
		<Tabs.Panel value={spec.value} {...spec.props}>
			{#snippet render({ props, state })}
				<div {...props} data-report={report(spec.value, state)}></div>
			{/snippet}
		</Tabs.Panel>
	{/each}
{/snippet}

{#if value !== undefined}
	<Tabs.Root bind:value={() => value, () => {}} {...root}>{@render content()}</Tabs.Root>
{:else}
	<Tabs.Root {...root}>{@render content()}</Tabs.Root>
{/if}
