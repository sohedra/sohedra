<!--
  A Field.Item inside a Field.Root, rendered through a `render` snippet that reports its state, with
  an optional Field.Label and Field.Description inside. The demo's item holds the label and the
  control only, rendered as they are.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	import FieldStateReport from "./field-state-report.svelte";

	let {
		item = {},
		label = false,
		description = false,
		onItemState = () => {},
	}: {
		item?: Record<string, unknown>;
		/** Renders a Field.Label (test id `label`) in the item. */
		label?: boolean;
		/** Renders a Field.Description (test id `description`) in the item. */
		description?: boolean;
		onItemState?: (state: Field.Item.State) => void;
	} = $props();
</script>

<Field.Root>
	<Field.Item data-testid="item" {...item}>
		{#snippet render({ props, state })}
			<div {...props}>
				<FieldStateReport {state} onState={onItemState} />
				{#if label}
					<Field.Label data-testid="label">Label</Field.Label>
				{/if}
				{#if description}
					<Field.Description data-testid="description">Message</Field.Description>
				{/if}
			</div>
		{/snippet}
	</Field.Item>
</Field.Root>
