<!--
  The demo in Sohedra's Form and a Field.Root with a Field.Error, or in a plain `<form>` (`native`),
  with Submit and Reset buttons. `control` is the Root's props; "None" (`null`) clears the field.
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import { Field, type FieldErrorProps, type FieldRootProps } from "#lib/components/field/index.js";
	import { Form, type FormProps } from "#lib/components/form/index.js";

	import SelectDemo from "./select-demo.svelte";

	type DemoProps = ComponentProps<typeof SelectDemo>;

	let {
		native = false,
		form = {},
		onSubmit,
		root,
		control = {},
		error = {},
		errorText,
		outside = false,
		items = [
			{ value: null, label: "None" },
			{ value: "apple", label: "Apple" },
			{ value: "banana", label: "Banana" },
		],
		...demo
	}: Omit<DemoProps, "rootProps" | "form" | "onsubmit"> & {
		/** A plain `<form>` instead of Sohedra's Form. Either is `id="form"`, `data-testid="form"`. */
		native?: boolean;
		/** Sohedra Form's props. */
		form?: FormProps;
		onSubmit?: (event: SubmitEvent) => void;
		/**
		 * Field.Root's props (`data-testid="field"`): a Field is always there in Sohedra's Form, and
		 * in a plain form only when given. A submit that gets through is prevented.
		 */
		root?: FieldRootProps;
		control?: DemoProps["rootProps"];
		error?: FieldErrorProps;
		/** Content shown instead of the field's error message. */
		errorText?: string;
		/** Renders the select after the form, which it names through `control.form`. */
		outside?: boolean;
	} = $props();

	function submit(event: SubmitEvent) {
		event.preventDefault();
		onSubmit?.(event);
	}
</script>

{#snippet select()}
	{#if !native || root}
		<Field.Root data-testid="field" {...root}>
			<SelectDemo {...demo} {items} rootProps={control} />
			{#if errorText !== undefined}
				<Field.Error data-testid="error" {...error}>{errorText}</Field.Error>
			{:else}
				<Field.Error data-testid="error" {...error} />
			{/if}
		</Field.Root>
	{:else}
		<SelectDemo {...demo} {items} rootProps={control} />
	{/if}
{/snippet}

{#snippet buttons()}
	<button type="submit">Submit</button>
	<button type="reset">Reset</button>
{/snippet}

{#if native}
	<form id="form" data-testid="form" onsubmit={submit}>
		{#if !outside}{@render select()}{/if}
		{@render buttons()}
	</form>
{:else}
	<Form id="form" data-testid="form" {...form} onsubmit={submit}>
		{#if !outside}{@render select()}{/if}
		{@render buttons()}
	</Form>
{/if}
{#if outside}{@render select()}{/if}
