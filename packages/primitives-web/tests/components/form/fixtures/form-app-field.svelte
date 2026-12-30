<!-- An app's own field: its label, its help and its message around whichever control it is given. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import type { FieldRootProps } from "#lib/components/field/field-types.js";
	import { Field } from "#lib/components/field/index.js";

	let {
		name,
		label,
		help,
		children,
		...root
	}: Omit<FieldRootProps, "children"> & {
		name: string;
		label: string;
		help?: string;
		children: Snippet;
	} = $props();
</script>

<Field.Root class="field" {name} data-testid="{name}-field" {...root}>
	<Field.Label class="label">{label}</Field.Label>
	{@render children()}
	{#if help}<Field.Description class="help">{help}</Field.Description>{/if}
	<Field.Error class="error" data-testid="{name}-error" />
</Field.Root>

<style>
	:global(.field) {
		display: grid;
		gap: 6px;
		padding: 8px 0;
	}
	:global(.label) {
		font: 600 13px system-ui;
	}
	:global(.help) {
		color: #555;
	}
	:global(.error) {
		color: #b00020;
	}
</style>
