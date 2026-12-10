<!--
  A NumberField in a Field.Root (`data-testid="root"`): a Root (every other prop, `value` bound)
  holding the Input, or the whole demo with `full`; the props below say what else it renders.
-->
<script lang="ts" module>
	import type { ValidityFlag } from "@sohedra/primitives-core/foundation/form";

	/** A Field.Error: its test id (default `error`), `match`, and text shown instead of the message. */
	export type ErrorSpec = { testid?: string; match?: boolean | ValidityFlag; text?: string };
</script>

<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import { NumberField } from "#lib/components/number-field/index.js";
	import type {
		NumberFieldInputProps,
		NumberFieldRootProps,
	} from "#lib/components/number-field/number-field-types.js";

	import NumberFieldDemo from "./number-field-demo.svelte";

	let {
		value = $bindable(),
		field = {},
		input = {},
		full = false,
		mounted = true,
		label = false,
		description = false,
		errors = [],
		external,
		buttonText = "external",
		inForm = false,
		...rest
	}: {
		/** The Field.Root props, or `false` for the number field without a Field. */
		field?: Field.Root.Props | false;
		input?: NumberFieldInputProps & Record<string, unknown>;
		full?: boolean;
		/** `false` leaves the number field out. */
		mounted?: boolean;
		/** A Field.Label (`data-testid="label"`) after the number field. */
		label?: boolean;
		/** A Field.Description (`data-testid="description"`) after the number field. */
		description?: boolean;
		/** A Field.Error for each entry. */
		errors?: ErrorSpec[];
		/** A button (`buttonText`) after the field that sets the value to this from outside. */
		external?: number | null;
		buttonText?: string;
		/** Puts the whole field in a Form. */
		inForm?: boolean;
	} & NumberFieldRootProps = $props();
</script>

{#snippet control()}
	{#if !mounted}
		<!-- Unmounted. -->
	{:else if full}
		<NumberFieldDemo {...rest} bind:value />
	{:else}
		<NumberField.Root {...rest} bind:value>
			<NumberField.Input {...input} />
		</NumberField.Root>
	{/if}
{/snippet}

{#snippet content()}
	{#if field === false}
		{@render control()}
	{:else}
		<Field.Root data-testid="root" {...field}>
			{@render control()}
			{#if label}
				<Field.Label data-testid="label" />
			{/if}
			{#if description}
				<Field.Description data-testid="description" />
			{/if}
			{#each errors as error, index (index)}
				{#if error.text !== undefined}
					<Field.Error data-testid={error.testid ?? "error"} match={error.match}
						>{error.text}</Field.Error
					>
				{:else}
					<Field.Error data-testid={error.testid ?? "error"} match={error.match} />
				{/if}
			{/each}
		</Field.Root>
	{/if}
	{#if external !== undefined}
		<button type="button" onclick={() => (value = external)}>{buttonText}</button>
	{/if}
{/snippet}

{#if inForm}
	<Form>{@render content()}</Form>
{:else}
	{@render content()}
{/if}
