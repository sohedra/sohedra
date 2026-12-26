<!-- A password in a form, whose toggle says what a press does. -->
<script lang="ts">
	import {
		Button,
		Field,
		Form,
		PasswordField,
		type PasswordFieldInputProps,
		type PasswordFieldRootProps,
	} from "../../../../src/index.js";

	let { input = {}, ...root }: PasswordFieldRootProps & { input?: PasswordFieldInputProps } =
		$props();

	let sent = $state("nothing");
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="password">
		<PasswordField.Root {...root}>
			<PasswordField.Group id="group" flexDirection="row" gap={1}>
				<PasswordField.Input id="input" width={12} placeholder="Password" required {...input} />
				<PasswordField.Toggle id="toggle">
					<PasswordField.ToggleIndicator match="off"
						><text>show</text></PasswordField.ToggleIndicator
					>
					<PasswordField.ToggleIndicator match="on"><text>hide</text></PasswordField.ToggleIndicator
					>
				</PasswordField.Toggle>
			</PasswordField.Group>
		</PasswordField.Root>
	</Field.Root>
	<Button id="submit" type="submit"><text>Send</text></Button>
	<Button id="reset" type="reset"><text>Clear</text></Button>
</Form>
<text id="sent">{sent === "nothing" ? sent : `sent ${sent.length} characters`}</text>
