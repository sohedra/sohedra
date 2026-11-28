<!--
  The canonical Field: a Field.Root (`data-testid="root"`) with a label "Label" (`label`), a control,
  a description (`description`) and an error (`error`), each part given its own props object; the
  other props say what they add where they are declared. `validate()` validates the field.
-->
<script lang="ts" module>
	import type { ValidityFlag } from "@sohedra/primitives-core/foundation/form";

	import type { FieldErrorProps } from "#lib/components/field/index.js";

	/** One Field.Error of `errors`: its test id (default `error`), `match`, text and other props. */
	export type FieldDemoError = {
		testid?: string;
		match?: boolean | ValidityFlag;
		/** Content shown instead of the field's error message. */
		text?: string;
		props?: FieldErrorProps;
	};
</script>

<script lang="ts">
	import {
		Field,
		type FieldControlProps,
		type FieldDescriptionProps,
		type FieldItemProps,
		type FieldLabelProps,
		type FieldRootActions,
		type FieldRootProps,
		type FieldValidityState,
	} from "#lib/components/field/index.js";

	import FieldContextProbe from "./field-context-probe.svelte";
	import FieldStateReport from "./field-state-report.svelte";

	let {
		root = {},
		label = {},
		control = {},
		description = {},
		error = {},
		errors,
		item = false,
		mounted = true,
		swapTo,
		onValidity,
		onCommit,
	}: {
		root?: FieldRootProps;
		label?: FieldLabelProps;
		control?: FieldControlProps;
		description?: FieldDescriptionProps;
		error?: FieldErrorProps;
		/** Replaces the error with one Field.Error per entry. */
		errors?: FieldDemoError[];
		/** Puts the label and the control in a Field.Item, with these props when it is an object. */
		item?: boolean | FieldItemProps;
		/** `false` leaves the control out. */
		mounted?: boolean;
		/** Replaces the control with a second one with these props. */
		swapTo?: FieldControlProps;
		/** Adds a Field.Validity that reports its state. */
		onValidity?: (state: FieldValidityState) => void;
		/** Receives the field's validation `commit`. */
		onCommit?: (commit: (value: unknown) => Promise<void>) => void;
	} = $props();

	let fieldRoot: FieldRootActions | undefined = $state();

	export function validate() {
		fieldRoot?.validate();
	}
</script>

{#snippet labelAndControl()}
	<Field.Label data-testid="label" {...label}>Label</Field.Label>
	{#if mounted}
		{#if swapTo}
			<Field.Control {...swapTo} />
		{:else}
			<Field.Control {...control} />
		{/if}
	{/if}
{/snippet}

<Field.Root data-testid="root" {...root} bind:this={fieldRoot}>
	{#if item}
		<Field.Item {...item === true ? {} : item}>{@render labelAndControl()}</Field.Item>
	{:else}
		{@render labelAndControl()}
	{/if}
	<Field.Description data-testid="description" {...description}>Description</Field.Description>
	{#if errors}
		{#each errors as spec, index (index)}
			{#if spec.text !== undefined}
				<Field.Error data-testid={spec.testid ?? "error"} match={spec.match} {...spec.props}
					>{spec.text}</Field.Error
				>
			{:else}
				<Field.Error data-testid={spec.testid ?? "error"} match={spec.match} {...spec.props} />
			{/if}
		{/each}
	{:else}
		<Field.Error data-testid="error" {...error} />
	{/if}
	{#if onValidity}
		<Field.Validity>
			{#snippet children({ state })}
				<FieldStateReport {state} onState={onValidity} />
			{/snippet}
		</Field.Validity>
	{/if}
	{#if onCommit}
		<FieldContextProbe {onCommit} />
	{/if}
</Field.Root>
