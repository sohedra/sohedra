<!-- An Input in a Field in a Form, with its value bound and shown. -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import { Input } from "#lib/components/input/index.js";

	let { onFormSubmit }: { onFormSubmit?: Form.Props["onFormSubmit"] } = $props();

	let value = $state("");
	let ref: HTMLElement | null = $state(null);
</script>

<Form {onFormSubmit}>
	<Field.Root name="email">
		<Field.Label>Email</Field.Label>
		<Input data-testid="input" type="email" required bind:value bind:ref />
		<Field.Error data-testid="error" />
	</Field.Root>
	<button type="submit">Submit</button>
</Form>
<output data-testid="value">{value}</output>
<output data-testid="ref">{ref?.tagName}</output>
