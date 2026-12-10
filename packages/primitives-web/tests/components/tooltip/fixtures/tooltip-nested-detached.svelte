<!--
  A nested tooltip inside a detached outer trigger on a handle, which the demo can't nest.
  The tree of "should support nested triggers inside a detached parent trigger".
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type { TooltipTriggerState } from "#lib/components/tooltip/tooltip-types.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let { delay }: { delay: number } = $props();

	const rowHandle = Tooltip.createHandle<string>();
</script>

{#snippet div({ props, children }: RenderSnippetProps<TooltipTriggerState>)}
	<div {...props}>{@render children?.()}</div>
{/snippet}

<Tooltip.Provider {delay}>
	<Tooltip.Trigger handle={rowHandle} payload="Row" data-testid="outer-trigger" render={div}>
		<span data-testid="outer-area">Row</span>
		<Tooltip.Root>
			<Tooltip.Trigger data-testid="inner-trigger" delay={0}>Inner</Tooltip.Trigger>
			<Tooltip.Portal>
				<Tooltip.Positioner>
					<Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	</Tooltip.Trigger>

	<Tooltip.Root handle={rowHandle}>
		{#snippet children({ payload })}
			<Tooltip.Portal>
				<Tooltip.Positioner>
					<Tooltip.Popup data-testid="outer-popup">{payload} tooltip</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		{/snippet}
	</Tooltip.Root>
</Tooltip.Provider>
