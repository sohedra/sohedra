<!--
  A Field.Control whose value lives in the parent, which the demo can't hold: its control stays
  unbound for every case that leaves the value alone. Buttons set the value from outside and
  "toggle" mounts and unmounts the control; the value shows in `data-testid="value"`.
-->
<script lang="ts">
	import {
		Field,
		type FieldControlProps,
		type FieldErrorProps,
		type FieldRootProps,
	} from "#lib/components/field/index.js";

	let {
		initial,
		mode = "bound",
		root = {},
		control = {},
		error = {},
		errorText,
		setTo = "external",
		json = false,
		onBlurValue,
	}: {
		initial?: string | number | null;
		/**
		 * `bind:value`; a function binding that stores numbers, as `Number(next)` does; `value={value}`;
		 * or `value={value}` with an `onValueChange` that stores it upper-cased.
		 */
		mode?: "bound" | "numeric" | "one-way" | "upper";
		root?: FieldRootProps;
		control?: FieldControlProps;
		error?: FieldErrorProps;
		/** Content the error shows instead of the field's error message. */
		errorText?: string;
		/** What the "set" button writes. */
		setTo?: string;
		/** Shows the value as JSON. */
		json?: boolean;
		/** Rewrites the value on blur, before the control's own blur. */
		onBlurValue?: (value: string) => string;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value: string | number | null | undefined = $state(initial);
	let mounted = $state(true);

	function handleBlur() {
		if (onBlurValue) {
			value = onBlurValue(String(value));
		}
	}
</script>

<Field.Root data-testid="root" {...root}>
	{#if mounted}
		{#if mode === "bound"}
			<Field.Control {...control} bind:value onblur={handleBlur} />
		{:else if mode === "numeric"}
			<Field.Control {...control} bind:value={() => value, (next) => (value = Number(next))} />
		{:else if mode === "one-way"}
			<Field.Control {...control} {value} />
		{:else}
			<Field.Control
				{...control}
				{value}
				onValueChange={(next: string) => (value = next.toUpperCase())}
			/>
		{/if}
	{/if}
	{#if errorText === undefined}
		<Field.Error data-testid="error" {...error} />
	{:else}
		<Field.Error data-testid="error" {...error}>{errorText}</Field.Error>
	{/if}
</Field.Root>
<button type="button" onclick={() => (value = setTo)}>set</button>
<button type="button" onclick={() => (value = "")}>clear</button>
<button type="button" onclick={() => (value = null)}>null</button>
<button type="button" onclick={() => (value = undefined)}>undefined</button>
<button type="button" onclick={() => (mounted = !mounted)}>toggle</button>
<output data-testid="value"
	>{json && value !== undefined ? JSON.stringify(value) : String(value)}</output
>
