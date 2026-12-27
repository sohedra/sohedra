<!-- An app's own field: its label and its message around whichever control it is given, and what it says of itself. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Field, type FieldRootProps } from "../../../../src/index.js";

	let {
		name,
		label,
		children: control,
		...root
	}: Omit<FieldRootProps, "children"> & {
		name: string;
		label: string;
		children: Snippet;
	} = $props();
</script>

<Field.Root {name} {...root}>
	{#snippet children({ state })}
		<Field.Label><text>{label}</text></Field.Label>
		{@render control()}
		<Field.Error data-testid={`${name}-error`} />
		<text data-testid={`${name}-state`}
			>{[state.dirty && "dirty", state.touched && "touched", state.valid === false && "invalid"]
				.filter(Boolean)
				.join(" ")}</text
		>
	{/snippet}
</Field.Root>
