<script lang="ts">
	import { Collapsible } from "../../../../src/index.js";
	import AppButton from "../../popover/fixtures/app-button.svelte";

	let { log = [], hasPanel = true }: { log?: string[]; hasPanel?: boolean } = $props();
</script>

<Collapsible.Root>
	{#snippet children({ state })}
		<Collapsible.Trigger ontap={() => void log.push("details")}>
			{#snippet render({ props })}
				<AppButton {...props} data-testid="trigger">{state.open ? "Less" : "More"}</AppButton>
			{/snippet}
		</Collapsible.Trigger>
		<Collapsible.Panel>
			{#snippet render({ props, children })}
				{#if hasPanel}
					<scroll-view {...props} data-testid="panel">{@render children?.()}</scroll-view>
				{/if}
			{/snippet}
			<text>It ships on Monday.</text>
			<Collapsible.Root>
				<Collapsible.Trigger data-testid="inner-trigger"><text>Address</text></Collapsible.Trigger>
				<Collapsible.Panel data-testid="inner-panel"><text>12 Hill Street</text></Collapsible.Panel>
			</Collapsible.Root>
		</Collapsible.Panel>
	{/snippet}
</Collapsible.Root>
