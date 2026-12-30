<!-- A form's part that the app can turn off, with a toolbar in it, whose items are one group. -->
<script lang="ts">
	import { Button, Fieldset, Toggle, ToggleGroup, Toolbar } from "../../../../src/index.js";

	let {
		log = [],
		disabled = false,
		isGroupOff = false,
	}: { log?: string[]; disabled?: boolean; isGroupOff?: boolean } = $props();
</script>

<Button id="before"><text>Before</text></Button>
<Fieldset.Root {disabled}>
	<Toolbar.Root>
		<Toolbar.Group disabled={isGroupOff} gap={1}>
			<Toolbar.Button id="Bold" onPress={() => void log.push("Bold")}
				><text>Bold</text></Toolbar.Button
			>
			<ToggleGroup onValueChange={(value) => void log.push(`align:${value.join("+")}`)}>
				<Toggle id="Left" value="Left"><text>Left</text></Toggle>
			</ToggleGroup>
			<Toolbar.Link id="Help" onPress={() => void log.push("Help")}><text>Help</text></Toolbar.Link>
			<Toolbar.Input id="Size" width={5} />
		</Toolbar.Group>
	</Toolbar.Root>
</Fieldset.Root>
