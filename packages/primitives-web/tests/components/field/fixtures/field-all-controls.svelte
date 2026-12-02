<!--
  A Form with a field of each field-aware control (Checkbox, CheckboxGroup with Field.Items,
  Field.Control, NumberField, RadioGroup, Select with `withSelect`, two Sliders, Switch), and
  `validate` on the `input` field: the demo holds one control.
-->
<script lang="ts">
	import { CheckboxGroup } from "#lib/components/checkbox-group/index.js";
	import { Checkbox } from "#lib/components/checkbox/index.js";
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import { NumberField } from "#lib/components/number-field/index.js";
	import { RadioGroup } from "#lib/components/radio-group/index.js";
	import { Radio } from "#lib/components/radio/index.js";
	import { Select } from "#lib/components/select/index.js";
	import { Slider } from "#lib/components/slider/index.js";
	import { Switch } from "#lib/components/switch/index.js";

	let {
		validate,
		onsubmit,
		withSelect = false,
	}: {
		validate: (value: unknown, formValues: Record<string, unknown>) => string | null | undefined;
		onsubmit: (event: SubmitEvent) => void;
		withSelect?: boolean;
	} = $props();
</script>

<Form {onsubmit}>
	<Field.Root name="checkbox">
		<Checkbox.Root defaultChecked />
	</Field.Root>

	<Field.Root name="checkbox-group">
		<CheckboxGroup defaultValue={["apple", "banana"]}>
			<Field.Item>
				<Checkbox.Root value="apple" />
			</Field.Item>
			<Field.Item>
				<Checkbox.Root value="banana" />
			</Field.Item>
		</CheckboxGroup>
	</Field.Root>

	<Field.Root name="input" {validate}>
		<Field.Control data-testid="input" type="url" defaultValue="https://example.com" />
	</Field.Root>

	<Field.Root name="number-field">
		<NumberField.Root defaultValue={13}>
			<NumberField.Input />
		</NumberField.Root>
	</Field.Root>

	<Field.Root name="radio-group">
		<RadioGroup defaultValue="cats">
			<Radio.Root value="cats" />
		</RadioGroup>
	</Field.Root>

	{#if withSelect}
		<Field.Root name="select">
			<Select.Root defaultValue="sans">
				<Select.Trigger />
				<Select.Portal>
					<Select.Positioner>
						<Select.Popup>
							<Select.Item value="sans" />
						</Select.Popup>
					</Select.Positioner>
				</Select.Portal>
			</Select.Root>
		</Field.Root>
	{/if}

	<Field.Root name="slider">
		<Slider.Root defaultValue={12}>
			<Slider.Control />
		</Slider.Root>
	</Field.Root>

	<Field.Root name="range-slider">
		<Slider.Root defaultValue={[25, 70]}>
			<Slider.Control />
		</Slider.Root>
	</Field.Root>

	<Field.Root name="switch">
		<Switch.Root defaultChecked={false} />
	</Field.Root>

	<button type="submit">submit</button>
</Form>
