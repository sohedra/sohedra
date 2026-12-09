<!--
  PasswordField as a page renders it: in a Field labelled "Password", its Input and a Toggle named
  "Show password" in a Group, with an icon for each visibility. `disabled`, `invalid` and
  `defaultRevealed` set the state; `invalid` shows the field's error.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { PasswordField } from "#lib/components/password-field/index.js";

	let {
		disabled,
		invalid,
		defaultRevealed,
	}: { disabled?: boolean; invalid?: boolean; defaultRevealed?: boolean } = $props();
</script>

<Field.Root name="password" {invalid}>
	<Field.Label>Password</Field.Label>
	<PasswordField.Root {disabled} {defaultRevealed}>
		<PasswordField.Group>
			<PasswordField.Input />
			<PasswordField.Toggle aria-label="Show password">
				<PasswordField.ToggleIndicator match="off">•</PasswordField.ToggleIndicator>
				<PasswordField.ToggleIndicator match="on">A</PasswordField.ToggleIndicator>
			</PasswordField.Toggle>
		</PasswordField.Group>
	</PasswordField.Root>
	{#if invalid}
		<Field.Error match>Required.</Field.Error>
	{/if}
</Field.Root>
