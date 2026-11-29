<!--
  Three tooltips nested in each other's triggers, which the demo can't nest.
  The tree of "should not open ancestor tooltips when hovering over a third-level nested trigger".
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
	<Tooltip.Trigger data-testid="grandparent-trigger" render={span}>
		Grandparent
		<Tooltip.Root>
			<Tooltip.Trigger data-testid="parent-trigger" render={span}>
				Parent
				<Tooltip.Root>
					<Tooltip.Trigger data-testid="child-trigger">Child</Tooltip.Trigger>
					<Tooltip.Portal>
						<Tooltip.Positioner>
							<Tooltip.Popup data-testid="child-popup">Child tooltip</Tooltip.Popup>
						</Tooltip.Positioner>
					</Tooltip.Portal>
				</Tooltip.Root>
			</Tooltip.Trigger>
			<Tooltip.Portal>
				<Tooltip.Positioner>
					<Tooltip.Popup data-testid="parent-popup">Parent tooltip</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	</Tooltip.Trigger>
	<Tooltip.Portal>
		<Tooltip.Positioner>
			<Tooltip.Popup data-testid="grandparent-popup">Grandparent tooltip</Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
</Tooltip.Root>
