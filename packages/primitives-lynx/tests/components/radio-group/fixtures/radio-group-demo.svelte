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
	<Field.Root name="size" data-testid="field">
		{#snippet children({ state })}
			<Field.Label data-testid="group-label"><text>Size</text></Field.Label>
			<RadioGroup bind:value data-testid="group" {...group}>
				{#each sizes as size (size)}
					<Field.Item>
						<Field.Label data-testid={`${size}-label`}>
							<Radio.Root data-testid={size} value={size} disabled={off.includes(size)}>
								<Radio.Indicator data-testid={`${size}-mark`}><text>*</text></Radio.Indicator>
							</Radio.Root>
							<text>{size}</text>
						</Field.Label>
					</Field.Item>
				{/each}
			</RadioGroup>
			<Field.Error data-testid="missing" match="valueMissing">Choose one</Field.Error>
			<text data-testid="field-state"
				>{state.touched ? "touched" : "untouched"} {state.focused ? "focused" : "unfocused"}</text
			>
		{/snippet}
	</Field.Root>
	<Button data-testid="submit" type="submit"><text>Send</text></Button>
	<Button data-testid="reset" type="reset"><text>Clear</text></Button>
</Form>
<text data-testid="value">{value ?? "nothing"}</text>
<text data-testid="sent">{sent}</text>
