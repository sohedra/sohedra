<!--
  An open Root on trigger 1 of two payload triggers, which `removeFirstTrigger()` unmounts while it
  owns the tooltip, which the demo can't do; `detached` puts the triggers outside on `handle`.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type { TooltipHandle, TooltipRootProps } from "#lib/components/tooltip/tooltip-types.js";

	let {
		handle,
		onOpenChange,
	}: {
		handle?: TooltipHandle<number> | undefined;
		onOpenChange?: TooltipRootProps<number>["onOpenChange"];
	} = $props();

	let showFirstTrigger = $state(true);

	export function removeFirstTrigger() {
		showFirstTrigger = false;
	}
</script>

{#snippet triggers()}
	<div style="display: flex; gap: 120px">
		{#if showFirstTrigger}
			<Tooltip.Trigger {handle} id="trigger-1" payload={1} delay={0}>Trigger 1</Tooltip.Trigger>
		{/if}
		<Tooltip.Trigger {handle} id="trigger-2" payload={2} delay={0}>Trigger 2</Tooltip.Trigger>
	</div>
{/snippet}

{#snippet portal(payload: number | undefined)}
	<Tooltip.Portal>
		<Tooltip.Positioner side="bottom" align="start">
			<Tooltip.Popup>
				<span data-testid="content">{payload}</span>
			</Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
{/snippet}

<div style="padding: 50px">
	{#if handle}
		{@render triggers()}
		<Tooltip.Root {handle} defaultOpen defaultTriggerId="trigger-1" {onOpenChange}>
			{#snippet children({ payload })}
				{@render portal(payload)}
			{/snippet}
		</Tooltip.Root>
	{:else}
		<Tooltip.Root defaultOpen defaultTriggerId="trigger-1" {onOpenChange}>
			{#snippet children({ payload }: { payload: number | undefined })}
				{@render triggers()}
				{@render portal(payload)}
			{/snippet}
		</Tooltip.Root>
	{/if}
</div>
