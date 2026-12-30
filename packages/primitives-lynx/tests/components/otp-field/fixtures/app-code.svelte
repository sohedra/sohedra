<script lang="ts" module>
	export type AppCodeProps = {
		log?: string[];
		/** How many slots it has, where that isn't its length. */
		slots?: number;
		slot?: OTPFieldInputProps;
		/** Whether the app draws the characters itself. */
		hasOwnSlots?: boolean;
		/** Whether there is a button in it that clears it. */
		hasClear?: boolean;
	} & Partial<OTPFieldRootProps>;
</script>

<script lang="ts">
	import {
		Button,
		OTPField,
		type OTPFieldInputProps,
		type OTPFieldRootProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		length = 4,
		slots = length,
		slot = {},
		hasOwnSlots = false,
		hasClear = false,
		value = $bindable(),
		onValueChange,
		onValueComplete,
		onValueInvalid,
		...root
	}: AppCodeProps = $props();
</script>

<OTPField.Root
	class="code"
	accessibility-label="Code"
	data-testid="root"
	{length}
	bind:value
	onValueChange={(next, details) => {
		log.push(`${next || "none"} ${details.reason}`);
		onValueChange?.(next, details);
	}}
	onValueComplete={(next, details) => {
		log.push(`complete ${next} ${details.reason}`);
		onValueComplete?.(next, details);
	}}
	onValueInvalid={(typed, details) => {
		log.push(`invalid ${typed} ${details.reason}`);
		onValueInvalid?.(typed, details);
	}}
	{...root}
>
	{#each { length: slots }, index (index)}
		{#if index === 2}<OTPField.Separator class="dash" />{/if}
		{#if hasOwnSlots}
			<OTPField.Input class="slot" {...slot}>
				{#snippet children({ state })}
					<text>{state.index}:{state.value || "?"}{state.active ? "|" : ""}</text>
				{/snippet}
			</OTPField.Input>
		{:else}
			<OTPField.Input class="slot" {...slot} />
		{/if}
	{/each}
	{#if hasClear}
		<Button data-testid="clear" ontap={() => (value = "")}><text>Clear</text></Button>
	{/if}
</OTPField.Root>

<style>
	:global {
		.code {
			display: flex;
			flex-direction: row;
			align-items: center;
		}
		.slot {
			width: 44px;
			height: 56px;
			margin-right: 8px;
			border: 1px solid #ced4da;
			border-radius: 12px;
		}
		.slot.ui-active {
			border-color: #1c7ed6;
		}
		.slot.ui-invalid {
			border-color: #c92a2a;
		}
		.dash {
			width: 8px;
			height: 2px;
			background-color: #868e96;
		}
	}
</style>
