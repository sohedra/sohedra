<!--
  A Form with Fields for the server-render test: generated ids, label and error associations, and
  a server error must survive hydration.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import { Switch } from "#lib/components/switch/index.js";
</script>

<Form data-testid="form" errors={{ email: "Email is already taken" }}>
	<Field.Root name="email">
		<Field.Label data-testid="label-email">Email</Field.Label>
		<Field.Control data-testid="control-email" type="email" defaultValue="taken@example.com" />
		<Field.Error data-testid="error-email" />
	</Field.Root>
	<Field.Root name="name">
		<Field.Label data-testid="label-name">Name</Field.Label>
		<Field.Control data-testid="control-name" required />
		<Field.Description data-testid="description-name">Your full name</Field.Description>
	</Field.Root>
	<Field.Root name="news">
		<Switch.Root data-testid="switch-news" />
	</Field.Root>
	<button type="submit">Submit</button>
</Form>
