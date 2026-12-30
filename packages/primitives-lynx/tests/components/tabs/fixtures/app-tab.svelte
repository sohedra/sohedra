<script lang="ts">
	import { Tabs, type TabsTabProps } from "../../../../src/index.js";

	let { label, ...rest }: Omit<TabsTabProps, "children"> & { label: string } = $props();
</script>

<Tabs.Tab class="tab" {...rest}>
	{#snippet children({ state })}
		<text class="label">{state.active ? `${label} *` : label}</text>
	{/snippet}
</Tabs.Tab>

<style>
	:global {
		.tab {
			padding: 8px 16px;
		}
		.tab.ui-active .label {
			font-weight: bold;
		}
	}
</style>
