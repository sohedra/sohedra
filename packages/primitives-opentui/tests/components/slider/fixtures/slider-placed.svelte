<script lang="ts">
	import { Button, Dialog, Menu, Popover, Slider, Toolbar } from "../../../../src/index.js";

	let {
		log = [],
		around,
	}: {
		log?: string[];
		around: "popover" | "dialog" | "toolbar" | "menu" | "scrollbox";
	} = $props();

	const told = (open: boolean, { reason }: { reason: string }) =>
		void log.push(`open ${open}:${reason}`);
</script>

{#snippet slider(orientation: "horizontal" | "vertical" = "horizontal")}
	<Slider.Root
		defaultValue={50}
		{orientation}
		onValueCommitted={(value) => void log.push(`commit ${value}`)}
	>
		<Slider.Control
			id="control"
			width={orientation === "vertical" ? 1 : 11}
			height={orientation === "vertical" ? 11 : 1}
		>
			<Slider.Track width="100%" height="100%" backgroundColor="#333333">
				<Slider.Thumb id="thumb"><text>●</text></Slider.Thumb>
			</Slider.Track>
		</Slider.Control>
	</Slider.Root>
{/snippet}

{#if around === "popover"}
	<Popover.Root defaultOpen onOpenChange={told}>
		<Popover.Trigger id="trigger"><text>Sound</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner align="start">
				<Popover.Popup id="popup" border>{@render slider()}</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
{:else if around === "dialog"}
	<Dialog.Root defaultOpen onOpenChange={told}>
		<Dialog.Portal>
			<Dialog.Backdrop />
			<Dialog.Popup id="popup" position="absolute" top={2} border>{@render slider()}</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{:else if around === "toolbar"}
	<Toolbar.Root id="toolbar" flexDirection="row" gap={1}>
		<Toolbar.Button id="mute"><text>Mute</text></Toolbar.Button>
		{@render slider()}
		<Toolbar.Button id="next"><text>Next</text></Toolbar.Button>
	</Toolbar.Root>
{:else if around === "menu"}
	<Menu.Root defaultOpen>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup id="popup">
					<Menu.Item id="mute"><text>Mute</text></Menu.Item>
					{@render slider()}
					<Menu.Item id="more"><text>More</text></Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{:else}
	<scrollbox id="page" width={30} height={10}>
		<Button id="top"><text>Top</text></Button>
		<box height={5}></box>
		{@render slider("vertical")}
		<box height={10}></box>
	</scrollbox>
{/if}
