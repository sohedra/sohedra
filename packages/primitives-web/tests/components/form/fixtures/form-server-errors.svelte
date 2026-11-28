<!--
  A Form that answers its own submit as a server would: it prevents the submission and sets
  `errors` from the submitted data, "Name is required" and "Age is required" for the empty fields
  "Name" and "Age". The demo's errors come only from its props.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";

	const fields = [
		{ name: "name", label: "Name" },
		{ name: "age", label: "Age" },
	];

	let errors: Record<string, string> = $state.raw({});

	function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		const data = new FormData(event.currentTarget as HTMLFormElement);
		errors = {
			...(data.get("name") === "" && { name: "Name is required" }),
			...(data.get("age") === "" && { age: "Age is required" }),
		};
	}
</script>

<Form {errors} {onsubmit}>
	{#each fields as field (field.name)}
		<Field.Root name={field.name}>
			<Field.Label>{field.label}</Field.Label>
			<Field.Control />
			<Field.Error data-testid="{field.name}-error" />
		</Field.Root>
	{/each}
	<button type="submit">Submit</button>
</Form>
