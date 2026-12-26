<script lang="ts">
	import { Toggle, type ToggleState } from "@sohedra/primitives-lynx/toggle";
	import { ToggleGroup } from "@sohedra/primitives-lynx/toggle-group";

	let align: readonly string[] = $state(["left"]);
	const look = ({ pressed }: ToggleState) =>
		`padding: 12px; border-radius: 8px; background-color: ${pressed ? "#fed7aa" : "#f5f5f5"}`;
</script>

<Toggle style={look}><text>Bold</text></Toggle>
<ToggleGroup bind:value={align} style="display: flex; flex-direction: row; margin-top: 16px">
	{#each ["left", "center", "right"] as side (side)}
		<Toggle value={side} style={look}><text>{side}</text></Toggle>
	{/each}
</ToggleGroup>
<text style="margin-top: 12px">Align: {align.join(", ") || "none"}</text>
