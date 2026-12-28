<script lang="ts">
	import { Button, Menu, type MenuRootActions, type MenuRootProps } from "../../../../src/index.js";

	let {
		log = [],
		names = ["notes.txt", "plan.md"],
		root = {},
		disabled,
		openOnHover = false,
	}: {
		log?: string[];
		/** The files, each with a trigger. */
		names?: string[];
		root?: Partial<MenuRootProps<string>>;
		/** The file whose trigger is disabled. */
		disabled?: string;
		openOnHover?: boolean;
	} = $props();

	const handle = Menu.createHandle<string>();
	let actions: MenuRootActions | undefined = $state();
	let created = 0;

	export const openFor = (triggerId: string) => handle.open(triggerId);
	export const closeAll = () => handle.close();
	export const isOpen = () => handle.isOpen;
	export const close = () => actions?.close();
	/** How often what is in the Viewport was made. */
	export const made = () => created;
	const count = () => void (created += 1);
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<box flexDirection="row" gap={1}>
		{#each names as name (name)}
			<Menu.Trigger
				id={`trigger ${name}`}
				{handle}
				payload={name}
				disabled={name === disabled}
				{openOnHover}
				delay={0}
			>
				{#snippet children({ state })}<text>{name} {state.open ? "▲" : "▼"}</text>{/snippet}
			</Menu.Trigger>
		{/each}
	</box>
	<Button id="after" marginTop={6} onPress={() => void log.push("after")}><text>After</text></Button
	>
</box>
<Menu.Root
	bind:this={actions}
	{handle}
	{...root}
	onOpenChange={(open, details) => {
		log.push(`${open}:${details.reason}:${details.trigger?.renderable?.id}`);
		root.onOpenChange?.(open, details);
	}}
>
	{#snippet children({ payload })}
		<Menu.Portal>
			<Menu.Positioner align="start">
				<Menu.Popup id="popup">
					<Menu.Viewport id="viewport">
						<text id="file" {@attach count}>{payload}</text>
					</Menu.Viewport>
					<Menu.Item id="item Open" onPress={() => void log.push(`open ${payload}`)}
						><text>Open</text></Menu.Item
					>
					<Menu.SubmenuRoot>
						<Menu.SubmenuTrigger id="item Share"><text>Share</text></Menu.SubmenuTrigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup id="popup Share">
									<Menu.Item id="item Mail" onPress={() => void log.push(`mail ${payload}`)}
										><text>Mail</text></Menu.Item
									>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.SubmenuRoot>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	{/snippet}
</Menu.Root>
