<script lang="ts">
	import { Button } from "@sohedra/primitives-lynx/button";
	import { Separator } from "@sohedra/primitives-lynx/separator";

	let presses = $state(0);
	const button = "margin-top: 12px; padding: 12px; border-radius: 8px; background-color:";
</script>

<Button style={`${button} #ff3e00`} ontap={() => presses++}>
	<text style="color: #ffffff">Press</text>
</Button>
<Button disabled style={`${button} #d4d4d4`} ontap={() => presses++}>
	<text style="color: #737373">Disabled</text>
</Button>
<Separator style="margin: 16px 0; height: 1px; background-color: #d4d4d4" />
<text>Pressed {presses} {presses === 1 ? "time" : "times"}</text>
