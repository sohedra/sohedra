<!-- A card with a tooltip, a button in it with one, and an icon in that with one. -->
<script lang="ts">
	import { Tooltip, type TooltipRootProps } from "../../../../src/index.js";

	let {
		log = [],
		delay = 0,
		buttonDelay = 0,
		card = {},
		disabled = false,
	}: {
		log?: string[];
		/** The delay of the card's tooltip. */
		delay?: number;
		buttonDelay?: number;
		card?: Partial<TooltipRootProps>;
		/** Whether the button's tooltip is disabled. */
		disabled?: boolean;
	} = $props();

	const told = (name: string) => (next: boolean, details: { reason: string }) =>
		void log.push(`${name}:${next}:${details.reason}`);
</script>

{#snippet tip(id: string)}
	<Tooltip.Portal>
		<Tooltip.Positioner side="right"
			><Tooltip.Popup {id}><text>About it</text></Tooltip.Popup></Tooltip.Positioner
		>
	</Tooltip.Portal>
{/snippet}

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Tooltip.Root {...card} onOpenChange={told("card")}>
		<Tooltip.Trigger id="card" {delay} width={20} height={5}>
			<text>Card</text>
			<Tooltip.Root onOpenChange={told("button")}>
				<Tooltip.Trigger
					id="button"
					delay={buttonDelay}
					{disabled}
					width={10}
					height={2}
					marginLeft={4}
				>
					<text>Send</text>
					<Tooltip.Root onOpenChange={told("icon")}>
						<Tooltip.Trigger id="icon" delay={0} width={2} marginLeft={6}
							><text>?</text></Tooltip.Trigger
						>
						{@render tip("tip icon")}
					</Tooltip.Root>
				</Tooltip.Trigger>
				{@render tip("tip button")}
			</Tooltip.Root>
		</Tooltip.Trigger>
		{@render tip("tip card")}
	</Tooltip.Root>
</box>
