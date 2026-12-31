<script lang="ts">
	import { Toggle, type ToggleState } from "@sohedra/primitives-lynx/toggle";
	import { ToggleGroup } from "@sohedra/primitives-lynx/toggle-group";
	import { Toolbar } from "@sohedra/primitives-lynx/toolbar";

	let last = $state("nothing");
	const look = "padding: 8px 12px; border-radius: 6px; background-color:";
	const toggle = ({ pressed }: ToggleState) => `${look} ${pressed ? "#fed7aa" : "#f5f5f5"}`;
</script>

<Toolbar.Root style="display: flex; flex-direction: row; align-items: center; column-gap: 6px">
	<Toolbar.Button style={`${look} #f5f5f5`} ontap={() => (last = "Undo")}>
		<text>Undo</text>
	</Toolbar.Button>
	<Toolbar.Separator style="width: 1px; height: 24px; background-color: #a3a3a3" />
	<ToggleGroup style="display: flex; flex-direction: row; column-gap: 6px">
		<Toggle value="b" style={toggle} accessibility-label="Bold"><text>B</text></Toggle>
		<Toggle value="i" style={toggle} accessibility-label="Italic"><text>I</text></Toggle>
	</ToggleGroup>
	<Toolbar.Input
		defaultValue="12"
		type="number"
		accessibility-label="Size"
		style="width: 56px; height: 36px; padding: 0 8px; border: 1px solid #a3a3a3; border-radius: 6px"
	/>
	<Toolbar.Link ontap={() => (last = "Help")}>
		<text style="color: #c2410c">Help</text>
	</Toolbar.Link>
</Toolbar.Root>
<text style="margin-top: 12px">Pressed: {last}</text>
