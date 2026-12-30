<script lang="ts">
	import {
		Field,
		NumberField,
		type NumberFieldDecrementProps,
		type NumberFieldIncrementProps,
		type NumberFieldInputProps,
		type NumberFieldRootProps,
		type NumberFieldScrubAreaProps,
	} from "../../../../src/index.js";

	let {
		value = $bindable(),
		label = "Amount",
		area = {},
		input = {},
		more = {},
		less = {},
		isLabel = false,
		hasArea = true,
		hasInput = true,
		hasMore = true,
		...root
	}: NumberFieldRootProps & {
		label?: string;
		area?: NumberFieldScrubAreaProps;
		input?: NumberFieldInputProps;
		more?: NumberFieldIncrementProps;
		less?: NumberFieldDecrementProps;
		/** Whether what the area says is the field's label. */
		isLabel?: boolean;
		hasArea?: boolean;
		hasInput?: boolean;
		hasMore?: boolean;
	} = $props();
</script>

<NumberField.Root id="amount" bind:value {...root}>
	{#snippet children({ state })}
		{#if hasArea}
			<NumberField.ScrubArea id="area" width={12} {...area}>
				{#if isLabel}
					<Field.Label id="area label"><text>{label}</text></Field.Label>
				{:else}
					<text>{label}{state.scrubbing ? " <>" : ""}</text>
				{/if}
			</NumberField.ScrubArea>
		{/if}
		<NumberField.Group
			id="group"
			flexDirection="row"
			border
			borderColor={state.valid === false ? "red" : "gray"}
		>
			<NumberField.Decrement id="less" paddingX={1} {...less}>
				{#snippet children({ state: button })}<text>{button.disabled ? "." : "-"}</text>{/snippet}
			</NumberField.Decrement>
			{#if hasInput}<NumberField.Input id="input" width={14} {...input} />{/if}
			{#if hasMore}
				<NumberField.Increment id="more" paddingX={1} {...more}>
					{#snippet children({ state: button })}<text>{button.disabled ? "." : "+"}</text>{/snippet}
				</NumberField.Increment>
			{/if}
		</NumberField.Group>
	{/snippet}
</NumberField.Root>
