<!-- A form with a name, an address its owner checks, and terms to accept; and what was submitted. -->
<script lang="ts">
	import {
		Button,
		Field,
		Form,
		Input,
		Switch,
		type FormActions,
		type FormProps,
	} from "../../../../src/index.js";

	let {
		actions = {},
		...form
	}: FormProps & {
		/** Takes the form's own actions, for the test. */ actions?: Partial<FormActions>;
	} = $props();

	let submitted = $state("nothing");
	let own: FormActions | undefined = $state();
	// Hands the form's actions to the test.
	$effect(
		() =>
			void Object.assign(actions, {
				submit: own?.submit,
				reset: own?.reset,
				validate: own?.validate,
			}),
	);
</script>

<Form bind:this={own} onFormSubmit={(values) => (submitted = JSON.stringify(values))} {...form}>
	<Field.Root name="name">
		<Input data-testid="name" required />
		<Field.Error data-testid="name-missing" match="valueMissing">Enter a name</Field.Error>
	</Field.Root>
	<Field.Root
		name="email"
		validate={(value) => (String(value).includes("@") ? null : "Not an address")}
	>
		<Input data-testid="email" defaultValue="a@b.c" />
		<Field.Error data-testid="email-error" />
	</Field.Root>
	<Field.Root name="terms">
		<Switch.Root data-testid="terms" required><text>Terms</text></Switch.Root>
		<Field.Error data-testid="terms-missing" match="valueMissing">Accept the terms</Field.Error>
	</Field.Root>
	<Button data-testid="submit" type="submit"><text>Send</text></Button>
	<Button data-testid="reset" type="reset"><text>Clear</text></Button>
</Form>
<text data-testid="submitted">{submitted}</text>
