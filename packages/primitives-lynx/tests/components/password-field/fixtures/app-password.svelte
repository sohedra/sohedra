<script lang="ts" module>
	export type AppPasswordProps = {
		log?: string[];
		/** What it asks for. */
		title?: string;
		input?: PasswordFieldInputProps;
		toggle?: PasswordFieldToggleProps;
		isInputShown?: boolean;
	} & Pick<PasswordFieldInputProps, "value" | "defaultValue" | "onValueChange"> &
		PasswordFieldRootProps;
</script>

<script lang="ts">
	import {
		PasswordField,
		type PasswordFieldInputProps,
		type PasswordFieldRootProps,
		type PasswordFieldToggleProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		title = "Password",
		input = {},
		toggle = {},
		isInputShown = true,
		value = $bindable(),
		defaultValue,
		onValueChange,
		revealed = $bindable(),
		onRevealedChange,
		...root
	}: AppPasswordProps = $props();
</script>

<PasswordField.Root
	bind:revealed
	onRevealedChange={(next, details) => {
		log.push(`${next ? "reveal" : "hide"} ${details.reason}`);
		onRevealedChange?.(next, details);
	}}
	{...root}
>
	<PasswordField.Group class="password" data-testid="group">
		{#if isInputShown}
			<PasswordField.Input
				class="input"
				accessibility-label={title}
				data-testid="input"
				bind:value
				{defaultValue}
				onValueChange={(next, details) => {
					log.push(`typed ${next.length}`);
					onValueChange?.(next, details);
				}}
				{...input}
			/>
		{/if}
		<PasswordField.Toggle
			class="toggle"
			accessibility-label="Show password"
			data-testid="toggle"
			{...toggle}
		>
			<PasswordField.ToggleIndicator class="icon" data-testid="closed-eye" match="off">
				<text>show</text>
			</PasswordField.ToggleIndicator>
			<PasswordField.ToggleIndicator class="icon" data-testid="open-eye" match="on">
				<text>hide</text>
			</PasswordField.ToggleIndicator>
			<PasswordField.ToggleIndicator data-testid="eye">
				<text>*</text>
			</PasswordField.ToggleIndicator>
		</PasswordField.Toggle>
	</PasswordField.Group>
</PasswordField.Root>

<style>
	:global {
		.password {
			display: flex;
			flex-direction: row;
			align-items: center;
			border: 1px solid #ced4da;
			border-radius: 12px;
		}
		.password.ui-invalid {
			border-color: #c92a2a;
		}
		.input {
			flex: 1;
			height: 48px;
			padding: 0 12px;
		}
		.toggle {
			width: 56px;
			height: 48px;
		}
		.toggle.ui-revealed {
			background-color: #e7f5ff;
		}
		.icon {
			transition: opacity 150ms;
		}
		.icon.ui-starting-style,
		.icon.ui-ending-style {
			opacity: 0;
		}
	}
</style>
