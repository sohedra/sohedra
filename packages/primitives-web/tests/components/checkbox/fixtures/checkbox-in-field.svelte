<!--
  The demo checkbox (`control`) in a Field.Root (`root`, `data-testid="root"`) with a Field.Label
  (`label`) beside, around or as a span around it, a Field.Description and a Field.Error (`error`).
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import type { CheckboxRootProps } from "#lib/components/checkbox/index.js";
	import { Field, type FieldErrorProps, type FieldRootProps } from "#lib/components/field/index.js";

	import CheckboxDemo from "./checkbox-demo.svelte";

	let {
		root = {},
		control = {},
		label = "sibling",
		labelText = "Label",
		renderSpan = false,
		mounted = true,
		error = {},
	}: {
		root?: FieldRootProps;
		control?: CheckboxRootProps;
		label?: "sibling" | "wrapping" | "non-native";
		labelText?: string;
		renderSpan?: boolean;
		mounted?: boolean;
		error?: FieldErrorProps;
	} = $props();
</script>

{#snippet theCheckbox()}
	{#if !mounted}
		<!-- Unmounted. -->
	{:else if renderSpan}
		<CheckboxRoot {...control}>
			{#snippet render({ props })}
				<span {...props}></span>
			{/snippet}
		</CheckboxRoot>
	{:else}
		<CheckboxDemo {...control} />
	{/if}
{/snippet}

<Field.Root data-testid="root" {...root}>
	{#if label === "wrapping"}
		<Field.Label data-testid="label">
			{@render theCheckbox()}
			{labelText}
		</Field.Label>
	{:else if label === "non-native"}
		<Field.Label data-testid="label" nativeLabel={false}>
			{#snippet render({ props })}
				<span {...props}>{@render theCheckbox()}{labelText}</span>
			{/snippet}
		</Field.Label>
	{:else}
		<Field.Label data-testid="label">{labelText}</Field.Label>
		{@render theCheckbox()}
	{/if}
	<Field.Description data-testid="description">Description</Field.Description>
	<Field.Error data-testid="error" {...error} />
</Field.Root>
