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
		<Input id="name" width={20} required />
		<Field.Error id="name-missing" match="valueMissing">Enter a name</Field.Error>
	</Field.Root>
	<Field.Root
		name="email"
		validate={(value) => (String(value).includes("@") ? null : "Not an address")}
	>
		<Input id="email" width={20} defaultValue="a@b.c" />
		<Field.Error id="email-error" />
	</Field.Root>
	<Field.Root name="terms">
		<Switch.Root id="terms" required><text>Terms</text></Switch.Root>
		<Field.Error id="terms-missing" match="valueMissing">Accept the terms</Field.Error>
	</Field.Root>
	<Button id="submit" type="submit"><text>Send</text></Button>
	<Button id="reset" type="reset"><text>Clear</text></Button>
</Form>
<text id="submitted">{submitted}</text>
