<!--
  An outer tooltip whose trigger holds two sibling nested tooltips, which the demo can't nest.
  The tree of "should not open the outer tooltip when moving between sibling nested triggers".
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type { TooltipTriggerState } from "#lib/components/tooltip/tooltip-types.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";
</script>

{#snippet span({ props, children }: RenderSnippetProps<TooltipTriggerState>)}
	<span {...props}>{@render children?.()}</span>
{/snippet}

<Tooltip.Root>
	<Tooltip.Trigger data-testid="outer-trigger" render={span}>
		Outer
		{#each ["a", "b"] as name (name)}
			<Tooltip.Root>
				<Tooltip.Trigger data-testid={`inner-${name}-trigger`}
					>Inner {name.toUpperCase()}</Tooltip.Trigger
				>
				<Tooltip.Portal>
					<Tooltip.Positioner>
						<Tooltip.Popup data-testid={`inner-${name}-popup`}
							>Inner {name.toUpperCase()} tooltip</Tooltip.Popup
						>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		{/each}
	</Tooltip.Trigger>
	<Tooltip.Portal>
		<Tooltip.Positioner>
			<Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
</Tooltip.Root>
