<script lang="ts">
	import { Button, Popover, type PopoverRootProps } from "../../../../src/index.js";

	let {
		log = [],
		names = ["Ada", "Grace", "Al"],
		root = {},
		openOnHover = false,
		attached = true,
	}: {
		log?: string[];
		/** The people, each with a trigger. */
		names?: string[];
		root?: Partial<PopoverRootProps<string>>;
		openOnHover?: boolean;
		/** Whether the popover that the triggers open is there. */
		attached?: boolean;
	} = $props();

	const handle = Popover.createHandle<string>();
	let created = 0;

	export const openFor = (triggerId: string) => handle.open(triggerId);
	export const closeAll = () => handle.close();
	export const isOpen = () => handle.isOpen;
	/** How often what is in the Viewport was made. */
	export const made = () => created;
	const count = () => void (created += 1);
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<box flexDirection="row" gap={6}>
		{#each names as name (name)}
			<Popover.Trigger id={`trigger ${name}`} {handle} payload={name} {openOnHover} delay={0}>
				{#snippet children({ state })}<text>{name} {state.open ? "▲" : "▼"}</text>{/snippet}
			</Popover.Trigger>
		{/each}
	</box>
	<Button id="after" marginTop={8} onPress={() => void log.push("after")}>
		<text>After</text>
	</Button>
</box>
{#if attached}
	<Popover.Root
		{handle}
		{...root}
		onOpenChange={(open, details) => {
			log.push(`${open}:${details.reason}:${details.trigger?.renderable?.id}`);
			root.onOpenChange?.(open, details);
		}}
	>
		{#snippet children({ payload })}
			<Popover.Portal>
				<Popover.Positioner align="start">
					<Popover.Popup id="popup">
						<Popover.Viewport id="viewport">
							{#snippet children({ state })}
								<text id="name" {@attach count}>{payload}</text>
								<text id="direction">
									{state.activationDirection ?? "still"}{state.transitioning ? "..." : ""}
								</text>
							{/snippet}
						</Popover.Viewport>
						<Popover.Close id="close"><text>Done</text></Popover.Close>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		{/snippet}
	</Popover.Root>
{/if}
