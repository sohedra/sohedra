<!--
  A NumberField in a Field.Root (`data-testid="root"`): a Root (every other prop forwarded, its
  `value` bound) holding the Input, or the whole demo with `full`.
  - `field`: the Field.Root props, or `false` for the number field without a Field.
  - `input`: the NumberField.Input props; `mounted: false` leaves the number field out.
  - `label` / `description`: a Field.Label (`data-testid="label"`) / Field.Description
    (`data-testid="description"`) after the number field; `errors`: a Field.Error per entry.
  - `external`: a button (`buttonText`) after the field that sets the value from outside.
  - `inForm`: the whole field in a Form.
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
		field?: Field.Root.Props | false;
		input?: NumberFieldInputProps & Record<string, unknown>;
		full?: boolean;
		mounted?: boolean;
		label?: boolean;
		description?: boolean;
		errors?: ErrorSpec[];
		external?: number | null;
		buttonText?: string;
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
