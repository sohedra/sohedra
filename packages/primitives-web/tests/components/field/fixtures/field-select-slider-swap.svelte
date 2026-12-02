<!--
  A Form whose Field named "value" holds a Select (`defaultValue` "sans") that "Toggle" swaps for a
  Slider (`defaultValue` 12): the demo's control is a Field.Control.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import { Select } from "#lib/components/select/index.js";
	import { Slider } from "#lib/components/slider/index.js";

	let { onFormSubmit }: { onFormSubmit: Form.Props["onFormSubmit"] } = $props();

	let showSlider = $state(false);
</script>

<Form {onFormSubmit}>
	<Field.Root name="value">
		{#if showSlider}
			<Slider.Root defaultValue={12}>
				<Slider.Control />
			</Slider.Root>
		{:else}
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
		{/if}
	</Field.Root>
	<button type="button" onclick={() => (showSlider = true)}>Toggle</button>
	<button type="submit">submit</button>
</Form>
