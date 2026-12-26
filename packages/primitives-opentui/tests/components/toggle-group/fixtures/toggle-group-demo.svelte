<!-- Three toggles in a group, the middle one disabled, and the group's value. -->
<script lang="ts">
	import {
		DirectionProvider,
		ToggleGroup,
		Toggle,
		type TextDirection,
	} from "../../../../src/index.js";

	let {
		value = $bindable(["left"]),
		multiple,
		disabled,
		direction,
	}: {
		value?: readonly string[];
		multiple?: boolean;
		disabled?: boolean;
		direction?: TextDirection;
	} = $props();
</script>

<box>
	<DirectionProvider {direction}>
		<ToggleGroup bind:value {multiple} {disabled} gap={1}>
			{#each ["left", "center", "right"] as side (side)}
				<Toggle id={side} value={side} disabled={side === "center"}><text>{side}</text></Toggle>
			{/each}
		</ToggleGroup>
	</DirectionProvider>
	<text>{value.join("+") || "none"}</text>
</box>
