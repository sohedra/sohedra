<!--
  A Form with a native `<fieldset>`, not Fieldset.Root, around two required fields: a text
  control named "text" and a switch named "toggle". `disabled` disables the native fieldset.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import { Switch } from "#lib/components/switch/index.js";

	let {
		disabled = true,
		onFormSubmit,
	}: { disabled?: boolean; onFormSubmit?: (values: Record<string, unknown>) => void } = $props();
</script>

<Form {onFormSubmit}>
	<fieldset {disabled}>
		<Field.Root name="text">
			<Field.Label>Text</Field.Label>
			<Field.Control required defaultValue="" />
			<Field.Error data-testid="text-error" match="valueMissing" />
		</Field.Root>
		<Field.Root name="toggle">
			<Field.Label>Toggle</Field.Label>
			<Switch.Root required value="on" />
		</Field.Root>
	</fieldset>
	<button type="submit">Submit</button>
</Form>
