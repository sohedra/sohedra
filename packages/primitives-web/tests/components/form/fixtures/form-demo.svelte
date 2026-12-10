<!--
  The canonical Form: a Form with every prop the test passes, around a required field "Name" with
  its error, and a submit button.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form, type FormProps } from "#lib/components/form/index.js";

	let props: FormProps = $props();
</script>

<Form {...props}>
	<Field.Root name="name">
		<Field.Label>Name</Field.Label>
		<Field.Control required />
		<Field.Error />
	</Field.Root>
	<button type="submit">Submit</button>
</Form>
