<!--
  The demo switch (`control`) in a Field.Root (`root`, `data-testid="root"`) with a Field.Label
  (`label`) beside, around or as a span around it, a Field.Description and a Field.Error (`error`).
-->
<script lang="ts">
	import { Field, type FieldErrorProps, type FieldRootProps } from "#lib/components/field/index.js";
	import { Switch, type SwitchRootProps } from "#lib/components/switch/index.js";

	import SwitchDemo from "./switch-demo.svelte";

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
		control?: SwitchRootProps;
		label?: "sibling" | "wrapping" | "non-native";
		labelText?: string;
		renderSpan?: boolean;
		mounted?: boolean;
		error?: FieldErrorProps;
	} = $props();
</script>

{#snippet theSwitch()}
	{#if !mounted}
		<!-- Unmounted. -->
	{:else if renderSpan}
		<Switch.Root {...control}>
			{#snippet render({ props })}
				<span {...props}></span>
			{/snippet}
		</Switch.Root>
	{:else}
		<SwitchDemo {...control} />
	{/if}
{/snippet}

<Field.Root data-testid="root" {...root}>
	{#if label === "wrapping"}
		<Field.Label data-testid="label">
			{@render theSwitch()}
			{labelText}
		</Field.Label>
	{:else if label === "non-native"}
		<Field.Label data-testid="label" nativeLabel={false}>
			{#snippet render({ props })}
				<span {...props}>{@render theSwitch()}{labelText}</span>
			{/snippet}
		</Field.Label>
	{:else}
		<Field.Label data-testid="label">{labelText}</Field.Label>
		{@render theSwitch()}
	{/if}
	<Field.Description data-testid="description">Description</Field.Description>
	<Field.Error data-testid="error" {...error} />
</Field.Root>
