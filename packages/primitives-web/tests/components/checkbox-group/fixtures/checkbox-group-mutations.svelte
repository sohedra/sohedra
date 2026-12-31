<!--
  A CheckboxGroup "a", "b", "c" bound to an array of the fixture's own (`raw`: `$state.raw`), in a
  Field "g" validating on change; buttons mutate the array in place or unset it.
-->
<script lang="ts">
	import CheckboxGroup from "#lib/components/checkbox-group/checkbox-group.svelte";
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import { Field } from "#lib/components/field/index.js";

	let {
		raw = false,
		initial,
		defaultValue,
		validate,
		second = false,
	}: {
		raw?: boolean;
		initial?: string[];
		defaultValue?: string[];
		validate?: (value: unknown) => string | null;
		/** Another, unbound group with a "b" checkbox (`data-testid="second"`). */
		second?: boolean;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);
	// svelte-ignore state_referenced_locally
	let rawValue = $state.raw(initial);
	const SIZED = "display: inline-block; width: 16px; height: 16px";

	export function getValue() {
		return raw ? rawValue : value;
	}
</script>

{#snippet boxes()}
	{#each ["a", "b", "c"] as item (item)}
		<CheckboxRoot value={item} data-testid={item} style={SIZED} />
	{/each}
{/snippet}

<Field.Root name="g" validationMode="onChange" {validate}>
	{#if raw}
		<CheckboxGroup bind:value={rawValue} {defaultValue} data-testid="group">
			{@render boxes()}
		</CheckboxGroup>
	{:else}
		<CheckboxGroup bind:value {defaultValue} data-testid="group">{@render boxes()}</CheckboxGroup>
	{/if}
	<Field.Error data-testid="error" />
</Field.Root>
<button type="button" onclick={() => (raw ? rawValue : value)!.push("b")}>push b</button>
<button type="button" onclick={() => (raw ? rawValue : value)!.splice(0)}>clear</button>
<button
	type="button"
	onclick={() => {
		if (raw) rawValue = undefined;
		else value = undefined;
	}}
>
	unset
</button>
{#if second}
	<CheckboxGroup><CheckboxRoot value="b" data-testid="second" style={SIZED} /></CheckboxGroup>
{/if}
