<script lang="ts">
	import { Switch } from "@sohedra/primitives-lynx/switch";

	let wifi = $state(true);
</script>

{#snippet thumb({ state }: { state: { checked: boolean } })}
	<Switch.Thumb
		style={`width: 26px; height: 26px; border-radius: 13px; background-color: #ffffff; margin-left: ${state.checked ? 22 : 2}px`}
	/>
{/snippet}

<text>Wi-Fi is {wifi ? "on" : "off"}</text>
<Switch.Root
	bind:checked={wifi}
	accessibility-label="Wi-Fi"
	style={`margin-top: 12px; width: 50px; height: 30px; justify-content: center; border-radius: 15px; background-color: ${wifi ? "#15803d" : "#a3a3a3"}`}
	children={thumb}
/>
<text style="margin-top: 24px">Disabled</text>
<Switch.Root
	disabled
	accessibility-label="Airplane mode"
	style="margin-top: 12px; width: 50px; height: 30px; justify-content: center; border-radius: 15px; background-color: #e5e5e5"
	children={thumb}
/>
