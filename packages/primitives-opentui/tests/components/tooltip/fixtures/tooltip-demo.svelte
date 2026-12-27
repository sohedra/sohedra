<!-- Two buttons with tooltips over a screen-wide box, so the mouse is always on a box. -->
<script lang="ts">
	import {
		Tooltip,
		type TooltipRootProps,
		type TooltipTriggerProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		trigger = {},
		groupDelay,
		timeout,
		nested = false,
		sideOffset,
		...root
	}: {
		log?: string[];
		trigger?: TooltipTriggerProps;
		groupDelay?: number;
		timeout?: number;
		/** Whether the first trigger holds another. */
		nested?: boolean;
		sideOffset?: number;
	} & TooltipRootProps = $props();

	const hear =
		(name: string): TooltipRootProps["onOpenChange"] =>
		(open, { reason }) =>
			void log.push(`${name}:${open}:${reason}`);
</script>

<box width="100%" height="100%" id="page">
	<Tooltip.Provider delay={groupDelay} {timeout}>
		<Tooltip.Root onOpenChange={hear("bold")} {...root}>
			<Tooltip.Trigger
				id="bold"
				position="absolute"
				left={10}
				top={4}
				width={10}
				delay={0}
				{...trigger}
			>
				<text>Bold</text>
				{#if nested}
					<Tooltip.Root onOpenChange={hear("inner")}>
						<Tooltip.Trigger
							id="inner"
							position="absolute"
							left={8}
							top={0}
							delay={trigger.delay ?? 0}><text>?</text></Tooltip.Trigger
						>
						<Tooltip.Portal>
							<Tooltip.Positioner
								><Tooltip.Popup><text>why</text></Tooltip.Popup></Tooltip.Positioner
							>
						</Tooltip.Portal>
					</Tooltip.Root>
				{/if}
			</Tooltip.Trigger>
			<Tooltip.Portal>
				<Tooltip.Positioner id="positioner" {sideOffset}>
					<Tooltip.Popup id="popup"><text>Ctrl+B</text></Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
		<Tooltip.Root onOpenChange={hear("italic")}>
			<Tooltip.Trigger id="italic" position="absolute" left={24} top={4} width={10}
				><text>Italic</text></Tooltip.Trigger
			>
			<Tooltip.Portal>
				<Tooltip.Positioner><Tooltip.Popup><text>Ctrl+I</text></Tooltip.Popup></Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	</Tooltip.Provider>
</box>
