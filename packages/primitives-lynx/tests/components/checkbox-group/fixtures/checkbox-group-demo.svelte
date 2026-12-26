<!-- Toppings with a checkbox for all of them, in a form that shows what it was sent. -->
<script lang="ts">
	import {
		Button,
		Checkbox,
		CheckboxGroup,
		Field,
		Form,
		type CheckboxGroupProps,
	} from "../../../../src/index.js";

	const ALL = ["ham", "olives", "corn"];

	let {
		value = $bindable(["ham"]),
		off = [],
		...group
	}: CheckboxGroupProps & {
		/** The toppings that are disabled. */ off?: readonly string[];
	} = $props();

	let sent = $state("nothing");
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="toppings">
		<Field.Label data-testid="group-label"><text>Toppings</text></Field.Label>
		<CheckboxGroup bind:value allValues={ALL} {...group}>
			<Checkbox.Root parent data-testid="all">
				{#snippet children({ state })}<text
						>{state.indeterminate ? "some" : state.checked ? "all" : "none"}</text
					>{/snippet}
			</Checkbox.Root>
			{#each ALL as topping (topping)}
				<Field.Item>
					<Field.Label data-testid={`${topping}-label`}>
						<Checkbox.Root data-testid={topping} value={topping} disabled={off.includes(topping)}
							><text>o</text></Checkbox.Root
						>
						<text>{topping}</text>
					</Field.Label>
				</Field.Item>
			{/each}
		</CheckboxGroup>
	</Field.Root>
	<Button data-testid="submit" type="submit"><text>Send</text></Button>
	<Button data-testid="reset" type="reset"><text>Clear</text></Button>
</Form>
<text data-testid="value">{value.join("+") || "nothing"}</text>
<text data-testid="sent">{sent}</text>
