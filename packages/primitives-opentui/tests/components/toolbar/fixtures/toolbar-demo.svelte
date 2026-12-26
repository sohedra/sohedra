<!-- A toolbar with a button that is off, a group, toggles, a link, a separator and a text field. -->
<script lang="ts">
	import { Toggle, ToggleGroup, Toolbar, type ToolbarRootProps } from "../../../../src/index.js";

	let {
		groupOff = false,
		inputOff = false,
		heard = [],
		...toolbar
	}: ToolbarRootProps & { groupOff?: boolean; inputOff?: boolean; heard?: string[] } = $props();

	const hear = (name: string) => () => void heard.push(name);
</script>

<Toolbar.Root id="toolbar" gap={1} {...toolbar}>
	<Toolbar.Button id="undo" onPress={hear("undo")}><text>Undo</text></Toolbar.Button>
	<Toolbar.Button id="gone" disabled focusableWhenDisabled={false}><text>Gone</text></Toolbar.Button
	>
	<Toolbar.Group disabled={groupOff} gap={1}>
		<Toolbar.Button id="cut" onPress={hear("cut")}><text>Cut</text></Toolbar.Button>
	</Toolbar.Group>
	<Toolbar.Separator id="separator" />
	<ToggleGroup defaultValue={["left"]}>
		<Toggle id="left" value="left"><text>Left</text></Toggle>
	</ToggleGroup>
	<Toolbar.Link id="help" onPress={hear("help")}><text>Help</text></Toolbar.Link>
	<Toolbar.Input id="size" defaultValue="12" disabled={inputOff} width={4} />
</Toolbar.Root>
