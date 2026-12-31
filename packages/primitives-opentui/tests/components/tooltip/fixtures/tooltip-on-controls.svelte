<!-- Tooltips on what an app has them on: a toolbar's buttons, and the triggers of other popups. -->
<script lang="ts">
	import { Button, Dialog, Menu, Popover, Toolbar, Tooltip } from "../../../../src/index.js";

	let { log = [], focusable = true }: { log?: string[]; focusable?: boolean } = $props();

	const told = (name: string) => (next: boolean, details: { reason: string }) =>
		void log.push(`${name}:${next}:${details.reason}`);
</script>

{#snippet tip(name: string)}
	<Tooltip.Portal>
		<Tooltip.Positioner side="right">
			<Tooltip.Popup id={`tip ${name}`}><text>About {name}</text></Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
{/snippet}

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Toolbar.Root gap={1}>
		<Toolbar.Button id="bold"><text>Bold</text></Toolbar.Button>
		<Tooltip.Root onOpenChange={told("save tip")}>
			<Tooltip.Trigger delay={0}>
				{#snippet render({ props })}
					<Toolbar.Button
						{...props}
						id="save"
						disabled
						focusableWhenDisabled={focusable}
						onPress={() => void log.push("save")}
					>
						<text>Save</text>
					</Toolbar.Button>
				{/snippet}
			</Tooltip.Trigger>
			{@render tip("save")}
		</Tooltip.Root>
	</Toolbar.Root>
	<Tooltip.Root onOpenChange={told("filters tip")}>
		<Popover.Root onOpenChange={told("filters")}>
			<Tooltip.Trigger delay={0}>
				{#snippet render({ props })}
					<Popover.Trigger {...props} id="filters"><text>Filters</text></Popover.Trigger>
				{/snippet}
			</Tooltip.Trigger>
			<Popover.Portal>
				<Popover.Positioner align="start">
					<Popover.Popup id="panel" border>
						<Tooltip.Root onOpenChange={told("apply tip")}>
							<Tooltip.Trigger delay={0}>
								{#snippet render({ props })}
									<Button {...props} id="apply" onPress={() => void log.push("apply")}>
										<text>Apply</text>
									</Button>
								{/snippet}
							</Tooltip.Trigger>
							{@render tip("apply")}
						</Tooltip.Root>
						<Tooltip.Root onOpenChange={told("done tip")}>
							<Tooltip.Trigger delay={0}>
								{#snippet render({ props })}
									<Popover.Close {...props} id="done"><text>Done</text></Popover.Close>
								{/snippet}
							</Tooltip.Trigger>
							{@render tip("done")}
						</Tooltip.Root>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
		{@render tip("filters")}
	</Tooltip.Root>
	<Tooltip.Root onOpenChange={told("sort tip")}>
		<Menu.Root onOpenChange={told("sort")}>
			<Tooltip.Trigger delay={0}>
				{#snippet render({ props })}
					<Menu.Trigger {...props} id="sort" marginTop={6}><text>Sort</text></Menu.Trigger>
				{/snippet}
			</Tooltip.Trigger>
			<Menu.Portal>
				<Menu.Positioner align="start">
					<Menu.Popup id="orders">
						<Menu.Item id="name"><text>Name</text></Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
		{@render tip("sort")}
	</Tooltip.Root>
	<Dialog.Root onOpenChange={told("dialog")}>
		<Dialog.Trigger id="rename"><text>Rename</text></Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Popup id="dialog" position="absolute" top={10} border>
				<Tooltip.Root onOpenChange={told("ok tip")}>
					<Tooltip.Trigger delay={0}>
						{#snippet render({ props })}
							<Dialog.Close {...props} id="ok"><text>OK</text></Dialog.Close>
						{/snippet}
					</Tooltip.Trigger>
					{@render tip("ok")}
				</Tooltip.Root>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</box>
