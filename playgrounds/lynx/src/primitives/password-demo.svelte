<script lang="ts">
	import { Field } from "@sohedra/primitives-lynx/field";
	import { PasswordField } from "@sohedra/primitives-lynx/password-field";

	const tooShort = (value: unknown) =>
		String(value).length < 8 ? "Use 8 characters or more" : null;
	const group =
		"display: flex; flex-direction: row; align-items: center; height: 44px; padding: 0 12px; border: 1px solid #a3a3a3; border-radius: 8px";
</script>

<Field.Root name="password" validate={tooShort} validationMode="onBlur">
	<Field.Label style="margin-bottom: 4px"><text>New password</text></Field.Label>
	<PasswordField.Root>
		<PasswordField.Group style={group}>
			<PasswordField.Input style="flex: 1; height: 42px" accessibility-label="New password" />
			<PasswordField.Toggle style="padding: 8px" accessibility-label="Show the password">
				<PasswordField.ToggleIndicator match="off"><text>Show</text></PasswordField.ToggleIndicator>
				<PasswordField.ToggleIndicator match="on"><text>Hide</text></PasswordField.ToggleIndicator>
			</PasswordField.Toggle>
		</PasswordField.Group>
	</PasswordField.Root>
	<Field.Error style="margin-top: 4px; color: #dc2626" />
</Field.Root>
