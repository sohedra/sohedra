<!--
  A switch in Field.Root (`data-testid="root"`): `label` wraps it, sits beside it or is a non-native
  span; `renderSpan`, `mounted`, `description` and `errors` add the other Field parts.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import type { SwitchRootProps } from "#lib/components/switch/index.js";
	import SwitchRoot from "#lib/components/switch/switch-root.svelte";

	import FieldErrors, { type ErrorSpec } from "./switch-field-errors.svelte";

	let {
		root = {},
		label,
		labelText = "Label",
		renderSpan = false,
		mounted = true,
		description = false,
		errors = [],
		...rest
	}: {
		root?: Record<string, unknown>;
		label?: "wrapping" | "sibling" | "non-native";
		labelText?: string;
		renderSpan?: boolean;
		mounted?: boolean;
		description?: boolean;
		errors?: ErrorSpec[];
	} & SwitchRootProps = $props();
</script>

{#snippet control()}
	{#if !mounted}
		<!-- Unmounted. -->
	{:else if renderSpan}
		<SwitchRoot {...rest}>
			{#snippet render({ props })}
				<span {...props}></span>
			{/snippet}
		</SwitchRoot>
	{:else}
		<SwitchRoot {...rest} />
	{/if}
{/snippet}

<Field.Root data-testid="root" {...root}>
	{#if label === "wrapping"}
		<Field.Label data-testid="label">
			{@render control()}
			{labelText}
		</Field.Label>
	{:else if label === "non-native"}
		<Field.Label data-testid="label" nativeLabel={false}>
			{#snippet render({ props })}
				<span {...props}>{@render control()}</span>
			{/snippet}
		</Field.Label>
	{:else}
		{#if label === "sibling"}
			<Field.Label data-testid="label">{labelText}</Field.Label>
		{/if}
		{@render control()}
	{/if}
	{#if description}
		<Field.Description data-testid="description" />
	{/if}
	<FieldErrors {errors} />
</Field.Root>
