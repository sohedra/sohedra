<!-- A checkbox to accept terms, in a form that shows what it was sent. -->
<script lang="ts">
	import { Checkbox, Field, Form, type CheckboxRootProps } from "../../../../src/index.js";

	let { checked = $bindable(), ...checkbox }: CheckboxRootProps = $props();

	let sent = $state("nothing");
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="terms">
		<Field.Label id="label" flexDirection="row" gap={1}>
			<Checkbox.Root id="checkbox" bind:checked {...checkbox}>
				<Checkbox.Indicator id="indicator">
					{#snippet children({ state })}<text>{state.indeterminate ? "-" : "x"}</text>{/snippet}
				</Checkbox.Indicator>
			</Checkbox.Root>
			<text>Terms</text>
		</Field.Label>
		<Field.Error id="missing" match="valueMissing">Accept them</Field.Error>
	</Field.Root>
</Form>
<text id="state">{checked ? "on" : "off"} {sent}</text>
