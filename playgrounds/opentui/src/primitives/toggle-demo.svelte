<script lang="ts">
	import { Toggle } from "@sohedra/primitives-opentui/toggle";
	import { ToggleGroup } from "@sohedra/primitives-opentui/toggle-group";

	let align: readonly string[] = $state(["left"]);
</script>

{#snippet label(name: string, pressed: boolean)}
	<text fg={pressed ? "#22c55e" : "#cccccc"}>{pressed ? `[${name}]` : ` ${name} `}</text>
{/snippet}

<Toggle border focusedBorderColor="#FFFF00" alignSelf="flex-start">
	{#snippet children({ state })}{@render label("Bold", state.pressed)}{/snippet}
</Toggle>
<ToggleGroup bind:value={align}>
	{#each ["left", "center", "right"] as side (side)}
		<Toggle value={side} border focusedBorderColor="#FFFF00">
			{#snippet children({ state })}{@render label(side, state.pressed)}{/snippet}
		</Toggle>
	{/each}
</ToggleGroup>
<text>Align: {align.join(", ") || "none"}</text>
