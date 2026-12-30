<script lang="ts">
	import type { Snippet } from "svelte";

	import {
		Checkbox,
		type CheckboxIndicatorProps,
		type CheckboxRootProps,
		Field,
	} from "../../../../src/index.js";

	let {
		words,
		checked = $bindable(),
		indicator = {},
		...rest
	}: Omit<CheckboxRootProps, "children"> & {
		words: Snippet;
		indicator?: CheckboxIndicatorProps;
	} = $props();
</script>

<Field.Label data-testid="label" class="row">
	<Checkbox.Root
		data-testid="checkbox"
		bind:checked
		class={({ checked: isOn, indeterminate }) => `box${isOn || indeterminate ? " is-full" : ""}`}
		{...rest}
	>
		<Checkbox.Indicator data-testid="mark" {...indicator}>
			{#snippet children({ state })}<text>{state.indeterminate ? "-" : "x"}</text>{/snippet}
		</Checkbox.Indicator>
	</Checkbox.Root>
	{@render words()}
</Field.Label>

<style>
	:global {
		.row {
			flex-direction: row;
			align-items: center;
		}
		.box {
			width: 24px;
			height: 24px;
			border: 1px solid #495057;
		}
		.is-full {
			background-color: #228be6;
		}
	}
</style>
