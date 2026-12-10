<!--
  The demo group (every other prop) in a Field.Root (`field`) with its label, description and errors,
  and another Field.Root named "other" after it. `validateField()` is Field.Root's own validation.
-->
<script lang="ts" module>
	import type { ValidityFlag } from "@sohedra/primitives-core/foundation/form";

	import type { CheckboxGroupDemoProps } from "./checkbox-group-demo.svelte";

	export type ErrorSpec = {
		/** The error's test id (default `error`). */
		testid?: string;
		match?: boolean | ValidityFlag;
		/** Content shown instead of the field's error message. */
		text?: string;
		props?: Record<string, unknown>;
	};

	export type CheckboxGroupInFieldProps = CheckboxGroupDemoProps & {
		field?: Record<string, unknown>;
		/** A Field.Label of this text. */
		fieldLabel?: string;
		/** A Field.Description for the group (`data-testid="group-description"`). */
		groupDescription?: string;
		/** A container the group moves into. */
		groupPortal?: HTMLElement;
		/** A Field.Error per entry. */
		errors?: ErrorSpec[];
		/** The props of a Field.Root named "other" with a Field.Control (`otherControl`) after it. */
		otherField?: Record<string, unknown>;
		otherControl?: Record<string, unknown>;
	};
</script>

<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	import CheckboxGroupDemo from "./checkbox-group-demo.svelte";

	let {
		field = {},
		fieldLabel,
		groupDescription,
		groupPortal,
		errors = [],
		otherField,
		otherControl = { defaultValue: "value" },
		...demo
	}: CheckboxGroupInFieldProps = $props();

	let fieldRoot: ReturnType<typeof Field.Root> | undefined = $state();
	let demoGroup: ReturnType<typeof CheckboxGroupDemo> | undefined = $state();

	export function validateField() {
		fieldRoot?.validate();
	}

	export function getValue() {
		return demoGroup?.getValue();
	}

	const portal = (container: HTMLElement | undefined) => (element: HTMLElement) => {
		container?.append(element);
	};
</script>

{#snippet theGroup()}
	{#if groupDescription !== undefined}
		<Field.Description data-testid="group-description">{groupDescription}</Field.Description>
	{/if}
	<CheckboxGroupDemo bind:this={demoGroup} {...demo} />
{/snippet}

<Field.Root bind:this={fieldRoot} {...field}>
	{#if fieldLabel !== undefined}
		<Field.Label>{fieldLabel}</Field.Label>
	{/if}
	{#if groupPortal}
		<div {@attach portal(groupPortal)}>{@render theGroup()}</div>
	{:else}
		{@render theGroup()}
	{/if}
	{#each errors as error, index (index)}
		{#if error.text !== undefined}
			<Field.Error data-testid={error.testid ?? "error"} match={error.match} {...error.props}>
				{error.text}
			</Field.Error>
		{:else}
			<Field.Error data-testid={error.testid ?? "error"} match={error.match} {...error.props} />
		{/if}
	{/each}
</Field.Root>
{#if otherField}
	<Field.Root name="other" {...otherField}>
		<Field.Control {...otherControl} />
	</Field.Root>
{/if}
