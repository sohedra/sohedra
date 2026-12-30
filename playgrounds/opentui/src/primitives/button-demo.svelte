<script lang="ts">
	import { Button } from "@sohedra/primitives-opentui/button";
	import { Separator } from "@sohedra/primitives-opentui/separator";

	let presses = $state(0);
</script>

<box flexDirection="row" gap={1}>
	<Button border focusedBorderColor="#FFFF00" onPress={() => presses++}><text> Press </text></Button
	>
	<Button border disabled><text fg="#777777"> Disabled </text></Button>
</box>
<Separator height={1} border={["bottom"]} />
<text>Pressed {presses} {presses === 1 ? "time" : "times"}</text>
