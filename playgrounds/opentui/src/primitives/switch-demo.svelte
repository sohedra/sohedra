<script lang="ts">
	import { Switch } from "@sohedra/primitives-opentui/switch";

	let wifi = $state(true);
</script>

<Switch.Root bind:checked={wifi} border focusedBorderColor="#FFFF00" width={8}>
	{#snippet children({ state })}
		<text fg={state.checked ? "#22c55e" : "#777777"}>{state.checked ? "  ●" : "●  "}</text>
	{/snippet}
</Switch.Root>
<text>Wi-Fi is {wifi ? "on" : "off"}</text>
