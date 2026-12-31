<script lang="ts">
	import {
		Button,
		Checkbox,
		CheckboxGroup,
		Field,
		Fieldset,
		type FieldsetLegendProps,
		Form,
		Input,
		Radio,
		RadioGroup,
		Switch,
	} from "../../../../src/index.js";

	let {
		isOff = false,
		isInnerOff = false,
		legend = {},
		log = [],
	}: {
		/** Whether the outer fieldset is off. */
		isOff?: boolean;
		/** Whether the one in it is. */
		isInnerOff?: boolean;
		legend?: FieldsetLegendProps;
		/** What the app is told. */
		log?: string[];
	} = $props();
</script>

{#snippet words(text: string)}<text>{text}</text>{/snippet}

<Form onFormSubmit={() => void log.push("submit")}>
	<Fieldset.Root disabled={isOff} data-testid="outer">
		<Fieldset.Legend data-testid="legend" {...legend}>{@render words("Contact")}</Fieldset.Legend>
		<Input data-testid="input" />
		<Fieldset.Root disabled={isInnerOff} data-testid="inner">
			<Fieldset.Legend data-testid="inner legend">{@render words("News")}</Fieldset.Legend>
			<Switch.Root data-testid="switch">{@render words("Weekly")}</Switch.Root>
			<Checkbox.Root data-testid="checkbox">{@render words("Daily")}</Checkbox.Root>
			<RadioGroup data-testid="radios">
				<Radio.Root data-testid="radio" value="mail">{@render words("Mail")}</Radio.Root>
			</RadioGroup>
			<CheckboxGroup data-testid="checkboxes">
				<Checkbox.Root data-testid="topic" value="art">{@render words("Art")}</Checkbox.Root>
			</CheckboxGroup>
			<Field.Root data-testid="field"><Input data-testid="inner input" /></Field.Root>
			<Button data-testid="button" ontap={() => void log.push("tap")}>
				{@render words("Test")}
			</Button>
			<Button data-testid="send" type="submit">{@render words("Send")}</Button>
		</Fieldset.Root>
	</Fieldset.Root>
	<Input data-testid="outside" />
</Form>
