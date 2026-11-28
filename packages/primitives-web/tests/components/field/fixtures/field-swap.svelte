<!-- Field.Root whose control is replaced by another one. -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	let {
		root = {},
		first = {},
		second = {},
		label,
	}: {
		root?: Record<string, unknown>;
		first?: Record<string, unknown>;
		second?: Record<string, unknown>;
		/** Renders a Field.Label (test id `label`) before the control with these props. */
		label?: Record<string, unknown>;
	} = $props();

	let swapped = $state(false);
</script>

<div>
	<Field.Root data-testid="root" {...root}>
		{#if label}
			<Field.Label data-testid="label" {...label}>Label</Field.Label>
		{/if}
		{#if swapped}
			<Field.Control data-testid="control" {...second} />
		{:else}
			<Field.Control data-testid="control" {...first} />
		{/if}
	</Field.Root>
	<button type="button" onclick={() => (swapped = true)}>swap</button>
</div>
