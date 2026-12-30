<script lang="ts">
	import { NumberField, type NumberFieldRootProps } from "../../../../src/index.js";

	let {
		told,
		root = {},
	}: {
		log?: string[];
		/** By part: the state it was given last. */
		told: Record<string, object>;
		root?: NumberFieldRootProps;
	} = $props();

	function tell(part: string, state: object) {
		told[part] = { ...state };
		return "";
	}
</script>

<NumberField.Root id="amount" {...root}>
	{#snippet children({ state })}
		<text>{tell("Root", state)}</text>
		<NumberField.ScrubArea id="area">
			{#snippet children({ state: area })}<text>{tell("ScrubArea", area)}Amount</text>{/snippet}
		</NumberField.ScrubArea>
		<NumberField.Group id="group">
			{#snippet children({ state: group })}
				<text>{tell("Group", group)}</text>
				<NumberField.Decrement id="less">
					{#snippet children({ state: less })}<text>{tell("Decrement", less)}-</text>{/snippet}
				</NumberField.Decrement>
				<NumberField.Input id="text">
					{#snippet render({ props, state: input })}
						<box border><input {...props} id="input" width={8} /></box>
						<text>{tell("Input", input)}</text>
					{/snippet}
				</NumberField.Input>
				<NumberField.Increment id="more">
					{#snippet children({ state: more })}<text>{tell("Increment", more)}+</text>{/snippet}
				</NumberField.Increment>
			{/snippet}
		</NumberField.Group>
	{/snippet}
</NumberField.Root>
