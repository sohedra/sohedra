<!-- A checkbox to accept terms, in a form that shows what it was sent. -->
<script lang="ts">
	import { Checkbox, Field, Form, type CheckboxRootProps } from "../../../../src/index.js";

	let { checked = $bindable(), ...checkbox }: CheckboxRootProps = $props();

	let sent = $state("nothing");
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="terms">
		<Field.Label data-testid="label">
			<Checkbox.Root data-testid="checkbox" bind:checked {...checkbox}>
				<Checkbox.Indicator data-testid="indicator">
					{#snippet children({ state })}<text>{state.indeterminate ? "-" : "x"}</text>{/snippet}
				</Checkbox.Indicator>
			</Checkbox.Root>
			<text>Terms</text>
		</Field.Label>
		<Field.Error data-testid="missing" match="valueMissing">Accept them</Field.Error>
	</Field.Root>
</Form>
<text data-testid="state">{checked ? "on" : "off"} {sent}</text>
