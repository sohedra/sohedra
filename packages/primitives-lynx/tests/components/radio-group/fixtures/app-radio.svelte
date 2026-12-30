<script lang="ts">
	import {
		Field,
		Radio,
		type RadioIndicatorProps,
		type RadioRootProps,
	} from "../../../../src/index.js";

	let {
		name,
		isBare = false,
		isItemOff = false,
		indicator = {},
		radio: own,
	}: {
		/** What it is called on the page, and for the test. */
		name: string;
		/** Whether it is there without an item and a label. */
		isBare?: boolean;
		/** Whether the item around the radio is off. */
		isItemOff?: boolean;
		indicator?: RadioIndicatorProps;
		/** The radio's own props. */
		radio: RadioRootProps<unknown>;
	} = $props();
</script>

{#snippet radio()}
	<Radio.Root
		data-testid={name}
		class={({ checked }) => (checked ? "circle is-chosen" : "circle")}
		{...own}
	>
		<Radio.Indicator data-testid={`${name}-dot`} {...indicator}><text>*</text></Radio.Indicator>
	</Radio.Root>
{/snippet}

{#if isBare}
	{@render radio()}
{:else}
	<Field.Item disabled={isItemOff}>
		<Field.Label data-testid={`${name}-label`} class="option">
			{@render radio()}
			<text>{name}</text>
		</Field.Label>
	</Field.Item>
{/if}

<style>
	:global {
		.option {
			flex-direction: row;
			align-items: center;
		}
		.circle {
			width: 24px;
			height: 24px;
			border-radius: 12px;
			border: 1px solid #495057;
		}
		.is-chosen {
			border-color: #228be6;
		}
	}
</style>
