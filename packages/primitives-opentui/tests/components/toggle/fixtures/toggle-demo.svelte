<!-- A toggle whose state its parent binds and shows, and which can refuse a change. -->
<script lang="ts">
	import { Toggle } from "../../../../src/index.js";

	let {
		pressed = $bindable(false),
		disabled,
		refuses = false,
	}: { pressed?: boolean; disabled?: boolean; refuses?: boolean } = $props();
</script>

<box>
	<Toggle
		id="toggle"
		bind:pressed
		{disabled}
		onPressedChange={(_pressed, details) => {
			if (refuses) details.cancel();
		}}><text>Bold</text></Toggle
	>
	<text>{pressed ? "bold" : "plain"}</text>
</box>
