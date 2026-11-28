<!--
  A form as a page renders it: an email field with a server error from `errors`, a name field,
  and a submit button.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";

	let {
		errors = { email: "Email is already taken." },
	}: { errors?: Record<string, string | string[]> } = $props();
</script>

<Form {errors}>
	<Field.Root name="email">
		<Field.Label>Email</Field.Label>
		<Field.Control type="email" defaultValue="ada@example.com" />
		<Field.Error />
	</Field.Root>
	<Field.Root name="name">
		<Field.Label>Name</Field.Label>
		<Field.Control />
	</Field.Root>
	<button type="submit">Submit</button>
</Form>
