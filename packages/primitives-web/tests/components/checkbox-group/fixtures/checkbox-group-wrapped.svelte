<!--
  An app using checkbox-group-wrapper: checkboxes "a" and "b", and pass-through props it changes
  later (`disabled`, `class`, `data-state`). With `mode="bound"`, the app binds the wrapper's
  `value` to a `$state` starting at `initial`; "unset" sets it to `undefined`.
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";

	import CheckboxGroupWrapper from "./checkbox-group-wrapper.svelte";

	let {
		mode,
		initial,
		defaultValue,
		disabled = false,
		className = "one",
		dataState = "one",
	}: {
		mode: "rest" | "fresh-spread" | "bound";
		initial?: string[];
		defaultValue?: string[];
		disabled?: boolean;
		className?: string;
		dataState?: string;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);
	const SIZED = "display: inline-block; width: 16px; height: 16px";

	export function getValue() {
		return value;
	}
</script>

{#snippet boxes()}
	<CheckboxRoot value="a" data-testid="a" style={SIZED} />
	<CheckboxRoot value="b" data-testid="b" style={SIZED} />
{/snippet}

{#if mode === "bound"}
	<CheckboxGroupWrapper
		{mode}
		bind:value
		{defaultValue}
		{disabled}
		class={className}
		data-state={dataState}
		children={boxes}
	/>
{:else}
	<CheckboxGroupWrapper
		{mode}
		{defaultValue}
		{disabled}
		class={className}
		data-state={dataState}
		children={boxes}
	/>
{/if}
<button type="button" onclick={() => (value = undefined)}>unset</button>
