<!--
  A Field.Root (`data-testid="root"`) without a name in a Form, holding a NumberField whose own
  `name` names the field; buttons change and clear that name. With `swappable`, a "swap" button
  replaces the NumberField with a Field.Control (`data-testid="control"`) with an empty default.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import { NumberField } from "#lib/components/number-field/index.js";

	let {
		name: initialName,
		defaultValue,
		swappable = false,
		onFormSubmit,
	}: {
		name?: string;
		defaultValue?: number;
		swappable?: boolean;
		onFormSubmit?: (values: Record<string, unknown>) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let name = $state(initialName);
	let swapped = $state(false);
</script>

<Form {onFormSubmit}>
	<Field.Root data-testid="root">
		{#if swapped}
			<Field.Control data-testid="control" defaultValue="" />
		{:else}
			<NumberField.Root {name} {defaultValue}>
				<NumberField.Input data-testid="control" />
			</NumberField.Root>
		{/if}
	</Field.Root>
	<button type="button" onclick={() => (name = "amount")}>Change name</button>
	<button type="button" onclick={() => (name = undefined)}>Clear name</button>
	{#if swappable}
		<button type="button" onclick={() => (swapped = true)}>swap</button>
	{/if}
	<button type="submit">submit</button>
</Form>
