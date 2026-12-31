<script lang="ts">
	import { Progress, type ProgressRootProps } from "../../../../src/index.js";

	let {
		of,
		hasOwnValue = false,
		getAriaValueText,
		...root
	}: ProgressRootProps & {
		/** What the app says of the value to a screen reader. */
		of?: string;
		/** Whether the app writes the value itself. */
		hasOwnValue?: boolean;
	} = $props();

	const spoken = (formatted: string, value: number | null) =>
		`${formatted || "some"} of ${of} (${value})`;
</script>

<Progress.Root
	class="progress"
	data-testid="root"
	accessibility-label="Upload"
	getAriaValueText={getAriaValueText ?? (of ? spoken : undefined)}
	{...root}
>
	<view class="row">
		<Progress.Label data-testid="label"><text>Upload</text></Progress.Label>
		{#if hasOwnValue}
			<Progress.Value data-testid="value">
				{#snippet children({ formattedValue, value, state })}
					{formattedValue}, {value}, {state.status}
				{/snippet}
			</Progress.Value>
		{:else}
			<Progress.Value data-testid="value" />
		{/if}
	</view>
	<Progress.Track class="track" data-testid="track">
		<Progress.Indicator class="bar" data-testid="indicator" />
	</Progress.Track>
</Progress.Root>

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
