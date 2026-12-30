<script lang="ts">
	import {
		PasswordField,
		type PasswordFieldInputProps,
		type PasswordFieldRootProps,
		type PasswordFieldToggleProps,
	} from "../../../../src/index.js";

	let {
		revealed = $bindable(),
		value = $bindable(),
		name = "",
		input = {},
		toggle = {},
		hasInput = true,
		...root
	}: PasswordFieldRootProps & {
		value?: PasswordFieldInputProps["value"];
		/** Goes before the ids, for a page with several. */
		name?: string;
		input?: PasswordFieldInputProps;
		toggle?: PasswordFieldToggleProps;
		hasInput?: boolean;
	} = $props();
</script>

<PasswordField.Root bind:revealed {...root}>
	<PasswordField.Group id={`${name}group`} flexDirection="row">
		{#snippet children({ state })}
			<text>{state.disabled ? "x" : ">"}</text>
			{#if hasInput}
				<PasswordField.Input
					id={`${name}input`}
					bind:value
					width={12}
					placeholder="Password"
					{...input}
				/>
			{/if}
			<PasswordField.Toggle id={`${name}toggle`} {...toggle}>
				<PasswordField.ToggleIndicator match="off"><text>show</text></PasswordField.ToggleIndicator>
				<PasswordField.ToggleIndicator match="on"><text>hide</text></PasswordField.ToggleIndicator>
				<PasswordField.ToggleIndicator>
					{#snippet children({ state: sign })}<text>{sign.revealed ? "(o)" : "(-)"}</text>{/snippet}
				</PasswordField.ToggleIndicator>
			</PasswordField.Toggle>
		{/snippet}
	</PasswordField.Group>
</PasswordField.Root>
