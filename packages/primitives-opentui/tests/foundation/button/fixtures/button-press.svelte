<!-- A pressable part six cells wide with nothing in it, so a press lands on the box itself. -->
<script lang="ts">
	import { useButton } from "../../../../src/foundation/button/index.js";
	import { Part, type PartUserProps } from "../../../../src/foundation/kernel/index.js";

	let {
		disabled = false,
		user = {},
		heard = [],
	}: { disabled?: boolean; user?: PartUserProps<object>; heard?: string[] } = $props();

	const button = useButton(() => ({ disabled }));
</script>

<box width={20} height={4}>
	<Part
		id="part"
		width={6}
		height={2}
		state={{}}
		onPress={() => heard.push("own")}
		{user}
		after={button.after}
	/>
</box>
