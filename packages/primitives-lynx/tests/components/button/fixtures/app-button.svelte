<script lang="ts">
	import { Button, type ButtonProps } from "../../../../src/index.js";

	let { label, ...rest }: Omit<ButtonProps, "children"> & { label: string } = $props();
</script>

<Button class="button" {...rest}>
	{#snippet children({ state })}
		<text>{state.disabled ? `${label} (off)` : label}</text>
	{/snippet}
</Button>

<style>
	:global {
		.button {
			padding: 12px;
		}
		.button.ui-disabled {
			opacity: 0.5;
		}
	}
</style>
