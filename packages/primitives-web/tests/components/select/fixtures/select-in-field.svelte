<!--
  The demo in a Field.Root with a Field.Label (before it, or a span after it), Description and Error.
  `control` is the Root's props, its `aria-*` going to the trigger; "None" (`null`) clears the field.
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import { Field, type FieldErrorProps, type FieldRootProps } from "#lib/components/field/index.js";

	import SelectDemo from "./select-demo.svelte";

	type DemoProps = ComponentProps<typeof SelectDemo>;

	let {
		root = {},
		control = {},
		label = "before",
		labelText = "Label",
		error = {},
		errorText,
		items = [
			{ value: null, label: "None" },
			{ value: "apple", label: "Apple" },
			{ value: "banana", label: "Banana" },
		],
		...demo
	}: Omit<DemoProps, "rootProps"> & {
		root?: FieldRootProps;
		control?: NonNullable<DemoProps["rootProps"]> & Record<`aria-${string}`, unknown>;
		/** Where the Field.Label is: before the select, or a non-native span after it. */
		label?: "before" | "after";
		labelText?: string;
		error?: FieldErrorProps;
		/** Content shown instead of the field's error message. */
		errorText?: string;
	} = $props();

	const rootProps = $derived(
		Object.fromEntries(Object.entries(control).filter(([key]) => !key.startsWith("aria-"))),
	);
	const triggerProps = $derived({
		...demo.triggerProps,
		...Object.fromEntries(Object.entries(control).filter(([key]) => key.startsWith("aria-"))),
	});
</script>

<Field.Root data-testid="root" {...root}>
	{#if label === "before"}<Field.Label data-testid="label">{labelText}</Field.Label>{/if}
	<SelectDemo {...demo} {items} {rootProps} {triggerProps} />
	{#if label === "after"}
		<Field.Label data-testid="label" nativeLabel={false}>
			{#snippet render({ props })}<span {...props}>{labelText}</span>{/snippet}
		</Field.Label>
	{/if}
	<Field.Description data-testid="description">Description</Field.Description>
	{#if errorText !== undefined}
		<Field.Error data-testid="error" {...error}>{errorText}</Field.Error>
	{:else}
		<Field.Error data-testid="error" {...error} />
	{/if}
</Field.Root>
