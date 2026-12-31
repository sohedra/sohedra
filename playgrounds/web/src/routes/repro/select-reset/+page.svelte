<!--
  A Select that only has its field's name in a SvelteKit remote form, as a form with no bindings
  has it: SvelteKit learns its value from the hidden input's events and reads the form on reset.
-->
<script lang="ts">
	import { Field } from "@sohedra/primitives-web/field";
	import { Form } from "@sohedra/primitives-web/form";

	import PlanSelect from "#lib/plan-select.svelte";

	import { choosePlan } from "./plan.remote.js";

	const plan = choosePlan.fields.plan.as("select");
</script>

<svelte:head>
	<title>Select reset</title>
</svelte:head>

<Form {...choosePlan} aria-label="Plan">
	<Field.Root class="field" name={plan.name}>
		<Field.Label class="label">Plan</Field.Label>
		<PlanSelect />
	</Field.Root>
	<button type="reset">Reset</button>
</Form>

<output data-testid="values">{JSON.stringify(choosePlan.fields.value() ?? {})}</output>
