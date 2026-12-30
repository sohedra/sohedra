<script lang="ts" module>
	export type AppNumberFieldProps = {
		log?: string[];
		/** What it asks for. */
		title?: string;
		hasInput?: boolean;
		hasArea?: boolean;
		area?: NumberFieldScrubAreaProps;
		group?: NumberFieldGroupProps;
		input?: NumberFieldInputProps;
		less?: NumberFieldDecrementProps;
		more?: NumberFieldIncrementProps;
	} & NumberFieldRootProps;
</script>

<script lang="ts">
	import {
		NumberField,
		type NumberFieldDecrementProps,
		type NumberFieldGroupProps,
		type NumberFieldIncrementProps,
		type NumberFieldInputProps,
		type NumberFieldRootProps,
		type NumberFieldScrubAreaProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		title = "Amount",
		hasInput = true,
		hasArea = true,
		area = {},
		group = {},
		input = {},
		less = {},
		more = {},
		value = $bindable(),
		onValueChange,
		onValueCommitted,
		...root
	}: AppNumberFieldProps = $props();
</script>

<NumberField.Root
	class="number"
	data-testid="root"
	bind:value
	onValueChange={(next, details) => {
		log.push(`${next} ${details.reason}`);
		onValueChange?.(next, details);
	}}
	onValueCommitted={(next, details) => {
		log.push(`done ${next} ${details.reason}`);
		onValueCommitted?.(next, details);
	}}
	{...root}
>
	{#if hasArea}
		<NumberField.ScrubArea class="area" data-testid="area" {...area}
			><text class="title">{title}</text></NumberField.ScrubArea
		>
	{/if}
	<NumberField.Group class="group" data-testid="group" {...group}>
		<NumberField.Decrement class="step" data-testid="less" {...less}
			><text>-</text></NumberField.Decrement
		>
		{#if hasInput}
			<NumberField.Input
				class="amount"
				accessibility-label={title}
				data-testid="input"
				{...input}
			/>
		{/if}
		<NumberField.Increment class="step" data-testid="more" {...more}
			><text>+</text></NumberField.Increment
		>
	</NumberField.Group>
</NumberField.Root>

<style>
	:global {
		.number {
			width: 240px;
		}
		.area {
			padding: 8px 0;
		}
		.number.ui-scrubbing .title {
			color: #1c7ed6;
		}
		.group {
			display: flex;
			flex-direction: row;
			align-items: center;
			border: 1px solid #ced4da;
			border-radius: 12px;
		}
		.group.ui-invalid {
			border-color: #c92a2a;
		}
		.step {
			width: 48px;
			height: 48px;
		}
		.step.ui-disabled {
			opacity: 0.4;
		}
		.amount {
			flex: 1;
			height: 48px;
			text-align: center;
		}
	}
</style>
