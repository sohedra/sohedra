<script lang="ts">
	import { Switch, type SwitchRootProps } from "../../../../src/index.js";

	let { checked = $bindable(), ...rest }: Omit<SwitchRootProps, "children"> = $props();
</script>

<Switch.Root
	data-testid="switch"
	bind:checked
	class={({ checked: isOn }) => (isOn ? "track is-on" : "track")}
	{...rest}
>
	<Switch.Thumb data-testid="thumb" class="thumb">
		{#snippet children({ state })}<text>{state.checked ? "on" : "off"}</text>{/snippet}
	</Switch.Thumb>
</Switch.Root>

<style>
	:global {
		.track {
			width: 48px;
			height: 28px;
			border-radius: 14px;
			background-color: #adb5bd;
		}
		.is-on {
			background-color: #40c057;
		}
		.thumb {
			width: 24px;
			height: 24px;
		}
	}
</style>
