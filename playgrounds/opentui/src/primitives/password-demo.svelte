<script lang="ts">
	import { Field } from "@sohedra/primitives-opentui/field";
	import { PasswordField } from "@sohedra/primitives-opentui/password-field";

	import { showFocus } from "../show-focus.js";

	const tooShort = (value: unknown) =>
		String(value).length < 8 ? "Use 8 characters or more" : null;
</script>

<Field.Root name="password" validate={tooShort} validationMode="onBlur">
	<Field.Label><text>New password</text></Field.Label>
	<PasswordField.Root>
		<PasswordField.Group flexDirection="row" gap={1}>
			<PasswordField.Input width={24} placeholder="8 characters or more" />
			<PasswordField.Toggle {@attach showFocus}>
				<PasswordField.ToggleIndicator match="off"><text>Show</text></PasswordField.ToggleIndicator>
				<PasswordField.ToggleIndicator match="on"><text>Hide</text></PasswordField.ToggleIndicator>
			</PasswordField.Toggle>
		</PasswordField.Group>
	</PasswordField.Root>
	<Field.Error fg="red" />
</Field.Root>
