<!-- A form as a page renders it, for the axe checks: two fields and a submit button, with the
  server's errors when `errors` is given. -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";

	let { errors }: { errors?: Record<string, string | string[]> } = $props();
</script>

<Form {errors} aria-label="Sign up" onsubmit={(event: SubmitEvent) => event.preventDefault()}>
	<Field.Root name="username">
		<Field.Label>Username</Field.Label>
		<Field.Control required />
		<Field.Error />
	</Field.Root>
	<Field.Root name="email">
		<Field.Label>Email</Field.Label>
		<Field.Control type="email" required />
		<Field.Error />
	</Field.Root>
	<button type="submit">Sign up</button>
</Form>
