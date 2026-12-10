<!--
  Two detached payload triggers on one handle, the second disabled (`renderedButton`: a disabled
  `<button>` through a `render` snippet), which the demo can't give; `hover` gives trigger 1
  `delay={0}`.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type { TooltipHandle } from "#lib/components/tooltip/tooltip-types.js";

	let {
		handle,
		hover = false,
		renderedButton = false,
	}: { handle: TooltipHandle<number>; hover?: boolean; renderedButton?: boolean } = $props();
</script>

<div>
	<Tooltip.Trigger {handle} payload={1} delay={hover ? 0 : undefined}>Trigger 1</Tooltip.Trigger>
	{#if renderedButton}
		<Tooltip.Trigger {handle} payload={2} delay={0}>
			{#snippet render({ props })}
				<button {...props} type="button" disabled>Trigger 2</button>
			{/snippet}
		</Tooltip.Trigger>
	{:else}
		<Tooltip.Trigger {handle} payload={2} disabled>Trigger 2</Tooltip.Trigger>
	{/if}

	<Tooltip.Root {handle}>
		{#snippet children({ payload })}
			<Tooltip.Portal>
				<Tooltip.Positioner>
					<Tooltip.Popup>
						<span data-testid="content">{payload}</span>
					</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		{/snippet}
	</Tooltip.Root>
</div>
