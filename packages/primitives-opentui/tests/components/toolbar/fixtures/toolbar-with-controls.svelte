<!--
  A toolbar whose items are other components: a switch, a toggle, two toggles of a group, a dialog's and a
  menu's trigger and a number field.
-->
<script lang="ts">
	import {
		Button,
		Dialog,
		Menu,
		NumberField,
		Switch,
		Toggle,
		ToggleGroup,
		Toolbar,
		type ToolbarRootOrientation,
	} from "../../../../src/index.js";

	let {
		log = [],
		disabled = false,
		isFixed = false,
		orientation,
	}: {
		log?: string[];
		/** Whether the buttons are disabled. */
		disabled?: boolean;
		/** Whether the number field is disabled. */
		isFixed?: boolean;
		orientation?: ToolbarRootOrientation;
	} = $props();
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Toolbar.Root gap={1} {orientation}>
		<Toolbar.Button {disabled}>
			{#snippet render({ props })}
				<Switch.Root {...props} id="wrap" onCheckedChange={(on) => void log.push(`wrap:${on}`)}
					><text>Wrap</text></Switch.Root
				>
			{/snippet}
		</Toolbar.Button>
		<Toolbar.Button {disabled}>
			{#snippet render({ props })}
				<Toggle {...props} id="mute" onPressedChange={(on) => void log.push(`mute:${on}`)}
					><text>Mute</text></Toggle
				>
			{/snippet}
		</Toolbar.Button>
		<ToggleGroup onValueChange={(value) => void log.push(`align:${value.join("+")}`)}>
			{#each ["left", "right"] as side (side)}
				<Toolbar.Button {disabled}>
					{#snippet render({ props })}
						<Toggle {...props} id={side} value={side}><text>{side}</text></Toggle>
					{/snippet}
				</Toolbar.Button>
			{/each}
		</ToggleGroup>
		<Dialog.Root onOpenChange={(open) => void log.push(`dialog:${open}`)}>
			<Toolbar.Button {disabled}>
				{#snippet render({ props })}
					<Dialog.Trigger {...props} id="share"><text>Share</text></Dialog.Trigger>
				{/snippet}
			</Toolbar.Button>
			<Dialog.Portal>
				<Dialog.Popup id="popup">
					<Button id="link"><text>Link</text></Button>
					<Button id="mail"><text>Mail</text></Button>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
		<Menu.Root onOpenChange={(open) => void log.push(`menu:${open}`)}>
			<Toolbar.Button {disabled}>
				{#snippet render({ props })}
					<Menu.Trigger {...props} id="more"><text>More</text></Menu.Trigger>
				{/snippet}
			</Toolbar.Button>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Item id="copy"><text>Copy</text></Menu.Item>
						<Menu.Item id="paste"><text>Paste</text></Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
		<NumberField.Root
			defaultValue={5}
			disabled={isFixed}
			onValueChange={(value) => void log.push(`size:${value}`)}
		>
			<Toolbar.Input id="size" width={5}>
				{#snippet render({ props })}<NumberField.Input {...props} />{/snippet}
			</Toolbar.Input>
		</NumberField.Root>
	</Toolbar.Root>
</box>
