<!--
  The demo group (every other prop) in a Field.Root (`field`) with its label, description, errors
  and a Fieldset around the group. `validateField()` is Field.Root's own validation.
-->
<script lang="ts" module>
	import type { ValidityFlag } from "@sohedra/primitives-core/foundation/form";

	import type { RadioGroupDemoProps } from "./radio-group-demo.svelte";

	export type ErrorSpec = {
		/** The error's test id (default `error`). */
		testid?: string;
		match?: boolean | ValidityFlag;
		/** Content shown instead of the field's error message. */
		text?: string;
		props?: Record<string, unknown>;
	};

	export type RadioGroupInFieldProps = RadioGroupDemoProps & {
		field?: Record<string, unknown>;
		/** A Field.Label, keyed by its id; a `<span>` with `nativeLabel: false`. */
		fieldLabel?: Record<string, unknown> | false;
		/** A Field.Description for the group (`data-testid="group-description"`). */
		groupDescription?: string;
		/** A Fieldset.Root around the group, its legend keyed by its id or left out with `false`. */
		fieldset?: { legend?: Record<string, unknown> | false } | false;
		/** A container the group moves into. */
		groupPortal?: HTMLElement;
		/** A Field.Error per entry. */
		errors?: ErrorSpec[];
	};
</script>

<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Fieldset } from "#lib/components/fieldset/index.js";

	import RadioGroupDemo from "./radio-group-demo.svelte";

	let {
		field = {},
		fieldLabel = false,
		groupDescription,
		fieldset = false,
		groupPortal,
		errors = [],
		...demo
	}: RadioGroupInFieldProps = $props();

	let fieldRoot: ReturnType<typeof Field.Root> | undefined = $state();
	let demoGroup: ReturnType<typeof RadioGroupDemo> | undefined = $state();

	export function validateField() {
		fieldRoot?.validate();
	}

	export function getValue() {
		return demoGroup?.getValue();
	}

	export function getInputRef() {
		return demoGroup?.getInputRef() ?? null;
	}

	const portal = (container: HTMLElement | undefined) => (element: HTMLElement) => {
		container?.append(element);
	};
</script>

{#snippet theGroup()}
	{#if groupDescription !== undefined}
		<Field.Description data-testid="group-description">{groupDescription}</Field.Description>
	{/if}
	{#if fieldset}
		<Fieldset.Root>
			{#if fieldset.legend !== false}
				{#key fieldset.legend?.id}
					<Fieldset.Legend {...fieldset.legend}>Legend</Fieldset.Legend>
				{/key}
			{/if}
			<RadioGroupDemo bind:this={demoGroup} {...demo} />
		</Fieldset.Root>
	{:else}
		<RadioGroupDemo bind:this={demoGroup} {...demo} />
	{/if}
{/snippet}

<Field.Root bind:this={fieldRoot} {...field}>
	{#if fieldLabel}
		{#key fieldLabel.id}
			{#if fieldLabel.nativeLabel === false}
				<Field.Label {...fieldLabel}>
					{#snippet render({ props, children })}
						<span {...props}>{@render children?.()}</span>
					{/snippet}
					Field label
				</Field.Label>
			{:else}
				<Field.Label {...fieldLabel}>Field label</Field.Label>
			{/if}
		{/key}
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
