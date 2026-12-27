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
		stopAt,
		...root
	}: NumberFieldRootProps & { stopAt?: number } = $props();

	// The app that makes the field read-only once it holds `stopAt`.
	const readOnly = $derived(root.readOnly || (stopAt !== undefined && value === stopAt));

	let sent = $state("nothing");
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="amount">
		<NumberField.Root bind:value {...root} {readOnly}>
			<NumberField.ScrubArea data-testid="area"><text>Amount</text></NumberField.ScrubArea>
			<NumberField.Group data-testid="group">
				<NumberField.Decrement data-testid="less"><text>-</text></NumberField.Decrement>
				<NumberField.Input data-testid="input" />
				<NumberField.Increment data-testid="more"><text>+</text></NumberField.Increment>
			</NumberField.Group>
		</NumberField.Root>
		<Field.Error data-testid="missing" match="valueMissing">Enter an amount</Field.Error>
		<Field.Error data-testid="over" match="rangeOverflow">Too much</Field.Error>
	</Field.Root>
	<Button data-testid="submit" type="submit"><text>Send</text></Button>
	<Button data-testid="reset" type="reset"><text>Clear</text></Button>
</Form>
<text data-testid="value">{value ?? "none"}</text>
<text data-testid="sent">{sent}</text>
