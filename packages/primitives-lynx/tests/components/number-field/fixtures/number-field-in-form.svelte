<script lang="ts">
	import {
		Button,
		Field,
		type FieldRootProps,
		Fieldset,
		Form,
		type FormProps,
		keepPage,
	} from "../../../../src/index.js";
	import AppNumberField, { type AppNumberFieldProps } from "./app-number-field.svelte";

	let {
		log = [],
		field = {},
		form = {},
		isGroupOff = false,
		hasField = true,
		isShown = true,
		...number
	}: AppNumberFieldProps & {
		field?: FieldRootProps;
		form?: FormProps;
		/** Whether the fieldset around the field is off. */
		isGroupOff?: boolean;
		hasField?: boolean;
		isShown?: boolean;
	} = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Form onFormSubmit={(values) => void log.push(`submit ${JSON.stringify(values)}`)} {...form}>
		<Fieldset.Root disabled={isGroupOff}>
			{#if hasField}
				<Field.Root name="amount" {...field}>
					{#snippet children({ state })}
						<Field.Label data-testid="label"><text>How much</text></Field.Label>
						{#if isShown}<AppNumberField {log} {...number} />{/if}
						<Field.Error data-testid="error" />
						<Field.Error data-testid="missing" match="valueMissing">Enter an amount</Field.Error>
						<Field.Error data-testid="over" match="rangeOverflow">Too much</Field.Error>
						<Field.Error data-testid="under" match="rangeUnderflow">Too little</Field.Error>
						<Field.Error data-testid="off" match="stepMismatch">Not a whole step</Field.Error>
						<text data-testid="state">
							{["touched", "dirty", "filled", "focused"]
								.filter((name) => state[name as keyof typeof state])
								.concat(state.valid === false ? "invalid" : state.valid ? "valid" : [])
								.join(" ")}
						</text>
					{/snippet}
				</Field.Root>
			{:else}
				<AppNumberField {log} {...number} />
			{/if}
		</Fieldset.Root>
		<Button data-testid="submit" type="submit"><text>Send</text></Button>
		<Button data-testid="reset" type="reset"><text>Clear</text></Button>
	</Form>
</scroll-view>
