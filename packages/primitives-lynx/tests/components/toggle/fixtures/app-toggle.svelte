<script lang="ts">
	import type { Snippet } from "svelte";

	import { Toggle, type ToggleProps } from "../../../../src/index.js";

	let {
		pressed = $bindable(),
		children: words,
		...rest
	}: Omit<ToggleProps, "children"> & { children: Snippet } = $props();
</script>

<Toggle class="toggle" bind:pressed {...rest}>
	{#snippet children({ state })}
		<text>{@render words()}{state.pressed ? " on" : ""}</text>
	{/snippet}
</Toggle>

<style>
	:global {
		.toggle.ui-pressed {
			background-color: lightblue;
		}
	}
</style>
