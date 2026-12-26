<!-- A button that logs its presses. -->
<script lang="ts">
	import { Button } from "../../../../src/index.js";

	let {
		disabled,
		focusableWhenDisabled,
		presses = [],
	}: { disabled?: boolean; focusableWhenDisabled?: boolean; presses?: string[] } = $props();
</script>

<Button
	id="button"
	{disabled}
	{focusableWhenDisabled}
	onPress={(event) => presses.push("name" in event ? event.name : event.type)}
>
	{#snippet children({ state })}
		<text>{state.disabled ? "Off" : "Save"}</text>
	{/snippet}
</Button>
