<script lang="ts">
	import { Meter, type MeterRootProps } from "../../../../src/index.js";

	let {
		of,
		hasOwnValue = false,
		getAriaValueText,
		...root
	}: MeterRootProps & {
		/** What the app says of the value to a screen reader. */
		of?: string;
		/** Whether the app writes the value itself. */
		hasOwnValue?: boolean;
	} = $props();

	const spoken = (formatted: string, value: number) => `${formatted || "some"} of ${of} (${value})`;
</script>

<Meter.Root
	class="meter"
	data-testid="root"
	accessibility-label="Storage"
	getAriaValueText={getAriaValueText ?? (of ? spoken : undefined)}
	{...root}
>
	<view class="row">
		<Meter.Label data-testid="label"><text>Storage</text></Meter.Label>
		{#if hasOwnValue}
			<Meter.Value data-testid="value">
				{#snippet children({ formattedValue, value })}{formattedValue} full, {value} GB{/snippet}
			</Meter.Value>
		{:else}
			<Meter.Value data-testid="value" />
		{/if}
	</view>
	<Meter.Track class="track" data-testid="track">
		<Meter.Indicator class="bar" data-testid="indicator" />
	</Meter.Track>
</Meter.Root>

<style>
	:global {
		.row {
			flex-direction: row;
			justify-content: space-between;
		}
		.track {
			height: 8px;
			border-radius: 4px;
			background-color: #e4e7eb;
		}
		.bar {
			background-color: #3b5bdb;
		}
	}
</style>
