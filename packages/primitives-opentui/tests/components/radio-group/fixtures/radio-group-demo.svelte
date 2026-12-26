<!-- Three sizes, in a form that shows what it was sent, and what the group's field says of itself. -->
<script lang="ts">
	import {
		Button,
		Field,
		Form,
		Radio,
		RadioGroup,
		type RadioGroupProps,
	} from "../../../../src/index.js";

	let {
		value = $bindable(),
		off = [],
		sizes = ["small", "medium", "large"],
		...group
	}: RadioGroupProps<string> & {
		/** The sizes that are disabled. */ off?: readonly string[];
		sizes?: readonly string[];
	} = $props();

	let sent = $state("nothing");
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="size" id="field">
		{#snippet children({ state })}
			<Field.Label id="group-label"><text>Size</text></Field.Label>
			<RadioGroup bind:value id="group" {...group}>
				{#each sizes as size (size)}
					<Field.Item>
						<Field.Label id={`${size}-label`} flexDirection="row" gap={1}>
							<Radio.Root id={size} value={size} disabled={off.includes(size)}>
								<Radio.Indicator id={`${size}-mark`}><text>*</text></Radio.Indicator>
							</Radio.Root>
							<text>{size}</text>
						</Field.Label>
					</Field.Item>
				{/each}
			</RadioGroup>
			<Field.Error id="missing" match="valueMissing">Choose one</Field.Error>
			<text id="field-state"
				>{state.touched ? "touched" : "untouched"} {state.focused ? "focused" : "unfocused"}</text
			>
		{/snippet}
	</Field.Root>
	<Button id="submit" type="submit"><text>Send</text></Button>
	<Button id="reset" type="reset"><text>Clear</text></Button>
</Form>
<text id="value">{value ?? "nothing"}</text>
<text id="sent">{sent}</text>
