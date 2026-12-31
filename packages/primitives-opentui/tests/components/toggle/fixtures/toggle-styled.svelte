<!-- The app's own toggle: a star that is filled while it is on. -->
<script lang="ts">
	import { Toggle, type ToggleProps } from "../../../../src/index.js";

	let { pressed = $bindable(), ...rest }: Omit<ToggleProps, "children" | "render"> = $props();
</script>

<Toggle bind:pressed paddingX={1} alignSelf="flex-start" {...rest}>
	{#snippet children({ state })}
		<text fg={state.disabled ? "gray" : "yellow"}>
			{state.pressed ? "★" : "☆"}{state.disabled ? " off" : ""}
		</text>
	{/snippet}
</Toggle>
