<!--
  The canonical CheckboxGroup: a CheckboxGroup (`group`) of `checkboxes`, each a Checkbox.Root sized
  for a real pointer and placed as its CheckboxSpec says.
-->
<script lang="ts" module>
	import type { FieldItemProps } from "#lib/components/field/index.js";

	export type CheckboxSpec = {
		key?: string;
		/** Checkbox.Root's props. */
		props?: Record<string, unknown>;
		/** A Field.Item around the checkbox, with these props. */
		item?: FieldItemProps | boolean;
		/** A Field.Label wrapping it or after it, or a wrapping native label, of `labelText`. */
		label?: "wrapping" | "after" | "native";
		labelText?: string;
		/** A Field.Description (`data-testid="description"`) after it. */
		description?: string;
		/** A disabled native `<fieldset>` around it. */
		fieldset?: boolean;
		/** Rendered through a `<button>` or a `<span>`, with `renderId` as its id. */
		render?: "button" | "span";
		renderId?: string;
		/** A container the checkbox moves into. */
		portal?: HTMLElement;
	};

	export type CheckboxGroupDemoProps = {
		group?: Record<string, unknown>;
		checkboxes?: CheckboxSpec[];
		/** Binds the group's `value` to a `$state` starting at `initial` (`getValue()` reads it). */
		binding?: boolean;
		initial?: string[] | undefined;
		/** A button per entry, its key as text, that sets the bound value to the entry's value. */
		setters?: Record<string, string[] | undefined>;
	};
</script>

<script lang="ts">
	import CheckboxGroup from "#lib/components/checkbox-group/checkbox-group.svelte";
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import { Field } from "#lib/components/field/index.js";

	let {
		group = {},
		checkboxes = [],
		binding = false,
		initial,
		setters = {},
	}: CheckboxGroupDemoProps = $props();

	const SIZED = "display: inline-block; width: 16px; height: 16px";

	// svelte-ignore state_referenced_locally
	let value = $state(initial);

	export function getValue() {
		return value;
	}

	const portal = (container: HTMLElement | undefined) => (element: HTMLElement) => {
		container?.append(element);
	};
</script>

{#snippet checkbox(spec: CheckboxSpec)}
	{#if spec.render}
		<CheckboxRoot nativeButton={spec.render === "button"} style={SIZED} {...spec.props}>
			{#snippet render({ props })}
				{#if spec.render === "button"}
					<button {...props} id={spec.renderId ?? props.id}></button>
				{:else}
					<span {...props} id={spec.renderId ?? props.id}></span>
				{/if}
			{/snippet}
		</CheckboxRoot>
	{:else}
		<CheckboxRoot style={SIZED} {...spec.props} />
	{/if}
{/snippet}

{#snippet labelled(spec: CheckboxSpec)}
	{#if spec.label === "wrapping"}
		<Field.Label data-testid="label">
			{@render checkbox(spec)}
			{spec.labelText}
		</Field.Label>
	{:else if spec.label === "native"}
		<label>
			{@render checkbox(spec)}
			{spec.labelText}
		</label>
	{:else if spec.label === "after"}
		{@render checkbox(spec)}
		<Field.Label data-testid="label">{spec.labelText}</Field.Label>
	{:else}
		{@render checkbox(spec)}
	{/if}
	{#if spec.description !== undefined}
		<Field.Description data-testid="description">{spec.description}</Field.Description>
	{/if}
{/snippet}

{#snippet entry(spec: CheckboxSpec)}
	{#if spec.item}
		<Field.Item {...spec.item === true ? {} : spec.item}>{@render labelled(spec)}</Field.Item>
	{:else}
		{@render labelled(spec)}
	{/if}
{/snippet}

{#snippet entries()}
	{#each checkboxes as spec, index (spec.key ?? index)}
		{#if spec.portal}
			<div {@attach portal(spec.portal)}>{@render entry(spec)}</div>
		{:else if spec.fieldset}
			<fieldset disabled>{@render entry(spec)}</fieldset>
		{:else}
			{@render entry(spec)}
		{/if}
	{/each}
{/snippet}

{#if binding}
	<CheckboxGroup bind:value {...group}>{@render entries()}</CheckboxGroup>
{:else}
	<CheckboxGroup {...group}>{@render entries()}</CheckboxGroup>
{/if}
{#each Object.entries(setters) as [text, next] (text)}
	<button type="button" onclick={() => (value = next)}>{text}</button>
{/each}
