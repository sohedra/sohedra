<script lang="ts">
	import { Checkbox, type CheckboxRootProps, Field } from "../../../../src/index.js";

	let {
		name,
		isBare = false,
		isItemOff = false,
		checkbox: own,
	}: {
		/** What it is called on the page, and for the test. */
		name: string;
		/** Whether it is there without an item and a label. */
		isBare?: boolean;
		/** Whether the item around the checkbox is off. */
		isItemOff?: boolean;
		/** The checkbox's own props. */
		checkbox: CheckboxRootProps;
	} = $props();
</script>

{#snippet checkbox()}
	<Checkbox.Root data-testid={name} {...own}
		><Checkbox.Indicator><text>x</text></Checkbox.Indicator></Checkbox.Root
	>
{/snippet}

{#if isBare}
	{@render checkbox()}
{:else}
	<Field.Item disabled={isItemOff}>
		<Field.Label data-testid={`${name}-label`}>
			{@render checkbox()}
			<text>{name}</text>
		</Field.Label>
	</Field.Item>
{/if}
