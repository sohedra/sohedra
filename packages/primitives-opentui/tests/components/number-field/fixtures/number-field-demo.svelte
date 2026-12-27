<!-- An amount in a form, with its steppers and an area to drag, and what the form was sent. -->
<script lang="ts">
	import {
		Button,
		Field,
		Form,
		NumberField,
		type NumberFieldRootProps,
	} from "../../../../src/index.js";

	let {
		value = $bindable(),
		areaWidth,
		stopAt,
		...root
	}: NumberFieldRootProps & { areaWidth?: number; stopAt?: number } = $props();

	// The app that makes the field read-only once it holds `stopAt`.
	const readOnly = $derived(root.readOnly || (stopAt !== undefined && value === stopAt));

	let sent = $state("nothing");
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="amount">
		<NumberField.Root bind:value {...root} {readOnly}>
			<NumberField.ScrubArea id="area" width={areaWidth}><text>Amount</text></NumberField.ScrubArea>
			<NumberField.Group id="group" flexDirection="row" gap={1}>
				<NumberField.Decrement id="less"><text>-</text></NumberField.Decrement>
				<NumberField.Input id="input" width={10} />
				<NumberField.Increment id="more"><text>+</text></NumberField.Increment>
			</NumberField.Group>
		</NumberField.Root>
		<Field.Error id="missing" match="valueMissing">Enter an amount</Field.Error>
		<Field.Error id="over" match="rangeOverflow">Too much</Field.Error>
	</Field.Root>
	<Button id="submit" type="submit"><text>Send</text></Button>
	<Button id="reset" type="reset"><text>Clear</text></Button>
</Form>
<text id="value">{value ?? "none"}</text>
<text id="sent">{sent}</text>
