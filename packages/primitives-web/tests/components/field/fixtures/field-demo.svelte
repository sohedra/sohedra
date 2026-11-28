<!--
  The canonical Field: a Field.Root with a label "Name", a control, a description and an error,
  each part given its own props object. `item` puts the label and the control in a Field.Item.
-->
<script lang="ts">
	import {
		Field,
		type FieldControlProps,
		type FieldDescriptionProps,
		type FieldErrorProps,
		type FieldLabelProps,
		type FieldRootProps,
	} from "#lib/components/field/index.js";

	let {
		root = {},
		label = {},
		control = {},
		description = {},
		error = {},
		item = false,
	}: {
		root?: FieldRootProps;
		label?: FieldLabelProps;
		control?: FieldControlProps;
		description?: FieldDescriptionProps;
		error?: FieldErrorProps;
		item?: boolean;
	} = $props();
</script>

<Field.Root {...root}>
	{#if item}
		<Field.Item>
			<Field.Label {...label}>Name</Field.Label>
			<Field.Control {...control} />
		</Field.Item>
	{:else}
		<Field.Label {...label}>Name</Field.Label>
		<Field.Control {...control} />
	{/if}
	<Field.Description {...description}>Your full name.</Field.Description>
	<Field.Error {...error} />
</Field.Root>
