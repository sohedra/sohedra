<!--
  A Field.Control whose value comes from the parent, with buttons that set it.
  - `mode`: `"bound"` (`bind:value`), `"one-way"` (`value={value}`), or `"upper"` (a
    controlled pattern: `value={value}` with an `onValueChange` that stores it upper-cased).
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	let {
		initial,
		mode = "bound",
		control = {},
	}: {
		initial?: string | null;
		mode?: "bound" | "one-way" | "upper";
		control?: Record<string, unknown>;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value: string | number | null | undefined = $state(initial);
</script>

<Field.Root data-testid="root">
	{#if mode === "bound"}
		<Field.Control data-testid="control" {...control} bind:value />
	{:else if mode === "one-way"}
		<Field.Control data-testid="control" {...control} {value} />
	{:else}
		<Field.Control
			data-testid="control"
			{...control}
			{value}
			onValueChange={(next: string) => (value = next.toUpperCase())}
		/>
	{/if}
</Field.Root>
<button type="button" onclick={() => (value = "parent")}>set</button>
<button type="button" onclick={() => (value = null)}>null</button>
<button type="button" onclick={() => (value = undefined)}>undefined</button>
<output data-testid="value">{value === undefined ? "undefined" : JSON.stringify(value)}</output>
