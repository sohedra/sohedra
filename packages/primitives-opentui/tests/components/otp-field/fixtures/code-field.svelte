<script lang="ts">
	import {
		Button,
		OTPField,
		type ButtonProps,
		type OTPFieldInputProps,
		type OTPFieldInputState,
		type OTPFieldRootProps,
	} from "../../../../src/index.js";

	let {
		value = $bindable(),
		length = 4,
		slots = length,
		slot = {},
		drawsItself = false,
		clearable = false,
		clear = {},
		...root
	}: Partial<OTPFieldRootProps> & {
		/** How many slots are rendered. */
		slots?: number;
		slot?: OTPFieldInputProps;
		/** Whether the slots show their character without help. */
		drawsItself?: boolean;
		/** Whether there is a button in it that clears it. */
		clearable?: boolean;
		clear?: ButtonProps;
	} = $props();

	const group = $derived(Math.ceil(slots / 2));
</script>

{#snippet character({ state }: { state: OTPFieldInputState })}
	<text>{state.active ? `[${state.value || " "}]` : ` ${state.value || "_"} `}</text>
{/snippet}

<OTPField.Root id="code" flexDirection="row" bind:value {length} {...root}>
	{#each { length: slots } as _, index (index)}
		{#if index === group}<text>-</text>{/if}
		<OTPField.Input
			id={`slot ${index}`}
			minWidth={1}
			minHeight={1}
			{...slot}
			children={drawsItself ? undefined : character}
		/>
	{/each}
	{#if clearable}
		<Button id="clear" onPress={() => (value = "")} {...clear}><text>x</text></Button>
	{/if}
</OTPField.Root>
