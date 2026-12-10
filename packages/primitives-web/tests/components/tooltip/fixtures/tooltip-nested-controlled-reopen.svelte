<!--
  A nested tooltip under an outer tooltip whose open state the parent holds, which the demo can't nest.
  The tree of "should not re-announce an open outer tooltip when the pending reopen fires": a
  button opens the controlled outer tooltip (`bind:open`) from outside.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type {
		TooltipRootChangeEventDetails,
		TooltipTriggerState,
	} from "#lib/components/tooltip/tooltip-types.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		delay,
		onOpenChange,
	}: {
		delay: number;
		onOpenChange: (open: boolean, eventDetails: TooltipRootChangeEventDetails) => void;
	} = $props();

	let open = $state(false);
</script>

{#snippet span({ props, children }: RenderSnippetProps<TooltipTriggerState>)}
	<span {...props}>{@render children?.()}</span>
{/snippet}

<div>
	<button
		data-testid="open-outer"
		aria-label="Open outer"
		onclick={() => (open = true)}
		type="button"
	></button>
	<Tooltip.Provider {delay}>
		<Tooltip.Root bind:open {onOpenChange}>
			<Tooltip.Trigger data-testid="outer-trigger" render={span}>
				<span data-testid="outer-area">Outer</span>
				<Tooltip.Root>
					<Tooltip.Trigger data-testid="inner-trigger" delay={delay * 10}>Inner</Tooltip.Trigger>
					<Tooltip.Portal>
						<Tooltip.Positioner>
							<Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
						</Tooltip.Positioner>
					</Tooltip.Portal>
				</Tooltip.Root>
			</Tooltip.Trigger>
			<Tooltip.Portal>
				<Tooltip.Positioner>
					<Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	</Tooltip.Provider>
</div>
