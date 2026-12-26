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

<Toolbar.Root data-testid="toolbar" {...toolbar}>
	<Toolbar.Button data-testid="undo" ontap={hear("undo")}><text>Undo</text></Toolbar.Button>
	<Toolbar.Button data-testid="gone" disabled focusableWhenDisabled={false}
		><text>Gone</text></Toolbar.Button
	>
	<Toolbar.Group disabled={groupOff}>
		<Toolbar.Button data-testid="cut" ontap={hear("cut")}><text>Cut</text></Toolbar.Button>
	</Toolbar.Group>
	<Toolbar.Separator data-testid="separator" />
	<ToggleGroup defaultValue={["left"]}>
		<Toggle data-testid="left" value="left"><text>Left</text></Toggle>
	</ToggleGroup>
	<Toolbar.Link data-testid="help" ontap={hear("help")}><text>Help</text></Toolbar.Link>
	<Toolbar.Input data-testid="size" defaultValue="12" disabled={inputOff} />
</Toolbar.Root>
