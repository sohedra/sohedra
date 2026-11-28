<!-- A Field.Control with `bind:value`, and buttons that set the bound value from outside. -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	import FieldErrors, { type ErrorSpec } from "./field-errors.svelte";

	let {
		initial,
		root = {},
		control = {},
		mounted = true,
		numeric = false,
		onBlurValue,
		setTo = "external",
		errors = [],
	}: {
		initial?: string | number;
		root?: Record<string, unknown>;
		control?: Record<string, unknown>;
		mounted?: boolean;
		/** Binds through a function binding that stores numbers, as `Number(nextValue)` does. */
		numeric?: boolean;
		/** Rewrites the bound value on blur (the control's own blur handling runs after). */
		onBlurValue?: (value: string) => string;
		/** The value the "set" button writes. */
		setTo?: string;
		errors?: ErrorSpec[];
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);

	function handleBlur() {
		if (onBlurValue) {
			value = onBlurValue(String(value));
		}
	}
</script>

<Field.Root data-testid="root" {...root}>
	{#if mounted}
		{#if numeric}
			<Field.Control
				data-testid="control"
				{...control}
				bind:value={() => value, (next) => (value = Number(next))}
			/>
		{:else}
			<Field.Control data-testid="control" {...control} bind:value onblur={handleBlur} />
		{/if}
	{/if}
	<FieldErrors {errors} />
</Field.Root>
<button type="button" onclick={() => (value = setTo)}>set</button>
<button type="button" onclick={() => (value = "")}>clear</button>
<button type="button" onclick={() => (mounted = !mounted)}>toggle</button>
<output data-testid="value">{String(value)}</output>
