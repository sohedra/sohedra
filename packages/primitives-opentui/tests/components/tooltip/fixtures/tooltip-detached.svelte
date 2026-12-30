<script lang="ts">
	import { Tooltip, type TooltipRootProps } from "../../../../src/index.js";

	let {
		log = [],
		names = ["Ada", "Grace"],
		disabled,
		root = {},
	}: {
		log?: string[];
		/** The people, each with a trigger. */
		names?: string[];
		/** The one whose trigger is disabled. */
		disabled?: string;
		root?: Partial<TooltipRootProps<string>>;
	} = $props();

	const handle = Tooltip.createHandle<string>();

	export const openFor = (triggerId: string) => handle.open(triggerId);
	export const closeAll = () => handle.close();
	export const isOpen = () => handle.isOpen;
</script>

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<box flexDirection="row" gap={6} marginTop={4}>
		{#each names as name (name)}
			<Tooltip.Trigger
				id={`trigger ${name}`}
				{handle}
				payload={name}
				disabled={name === disabled}
				delay={0}
			>
				{#snippet children({ state })}<text>{name}{state.open ? "*" : ""}</text>{/snippet}
			</Tooltip.Trigger>
		{/each}
	</box>
</box>
<Tooltip.Root
	{handle}
	{...root}
	onOpenChange={(open, details) => {
		log.push(`${open}:${details.reason}:${details.trigger?.renderable?.id}`);
		root.onOpenChange?.(open, details);
	}}
>
	{#snippet children({ payload })}
		<Tooltip.Portal>
			<Tooltip.Positioner align="start">
				<Tooltip.Popup id="popup">
					<Tooltip.Viewport>
						{#snippet children({ state })}
							<text id="name">{payload}</text>
							<text id="direction">{state.activationDirection ?? "still"}</text>
						{/snippet}
					</Tooltip.Viewport>
				</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	{/snippet}
</Tooltip.Root>
