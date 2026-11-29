<!--
  The canonical NumberField from all its parts: a Root (every other prop forwarded) holding a Group
  with the Input, both steppers and a ScrubArea, one props object per part. The app holds `value`,
  which the field writes back (`getValue()` reads it) unless `valueFixed` (a parent that never takes the field's changes);
  `external` adds a button (`externalLabel`) that sets the value from outside.
-->
<script lang="ts">
	import { NumberField } from "#lib/components/number-field/index.js";
	import type {
		NumberFieldDecrementProps,
		NumberFieldGroupProps,
		NumberFieldIncrementProps,
		NumberFieldInputProps,
		NumberFieldRootProps,
		NumberFieldScrubAreaProps,
	} from "#lib/components/number-field/number-field-types.js";

	let {
		value = $bindable(),
		valueFixed = false,
		external,
		externalLabel = "external",
		mounted = true,
		groupProps = {},
		inputProps = {},
		incrementProps = {},
		decrementProps = {},
		scrubAreaProps = {},
		withInput = true,
		withIncrement = true,
		withDecrement = true,
		withScrubArea = true,
		...rootProps
	}: NumberFieldRootProps & {
		/** Passes `value` without taking the field's writes back. */
		valueFixed?: boolean;
		/** Adds a button (named `externalLabel`) that sets the value to this from outside. */
		external?: number | null;
		externalLabel?: string;
		/** `false` unmounts the field. */
		mounted?: boolean;
		groupProps?: NumberFieldGroupProps & Record<string, unknown>;
		inputProps?: NumberFieldInputProps & Record<string, unknown>;
		incrementProps?: NumberFieldIncrementProps & Record<string, unknown>;
		decrementProps?: NumberFieldDecrementProps & Record<string, unknown>;
		scrubAreaProps?: NumberFieldScrubAreaProps & Record<string, unknown>;
		withInput?: boolean;
		withIncrement?: boolean;
		withDecrement?: boolean;
		withScrubArea?: boolean;
	} = $props();

	/** The value the field wrote back, as the app holds it. */
	export function getValue() {
		return value;
	}
</script>

{#snippet parts()}
	<NumberField.Group {...groupProps}>
		{#if withInput}
			<NumberField.Input {...inputProps} />
		{/if}
		{#if withIncrement}
			<NumberField.Increment style="width: 24px; height: 24px" {...incrementProps} />
		{/if}
		{#if withDecrement}
			<NumberField.Decrement style="width: 24px; height: 24px" {...decrementProps} />
		{/if}
		{#if withScrubArea}
			<NumberField.ScrubArea {...scrubAreaProps} />
		{/if}
	</NumberField.Group>
{/snippet}

{#if mounted}
	{#if valueFixed}
		<NumberField.Root {...rootProps} bind:value={() => value, () => {}}>
			{@render parts()}
		</NumberField.Root>
	{:else}
		<NumberField.Root {...rootProps} bind:value>
			{@render parts()}
		</NumberField.Root>
	{/if}
{/if}
{#if external !== undefined}
	<button type="button" onclick={() => (value = external)}>{externalLabel}</button>
{/if}
