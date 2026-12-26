<!-- A text field and a switch, each in a field of its own, with what each field says of itself. -->
<script lang="ts">
	import {
		Button,
		Field,
		Switch,
		type FieldControlProps,
		type FieldRootProps,
	} from "../../../../src/index.js";

	let {
		value = $bindable(),
		control = {},
		...field
	}: FieldRootProps & { value?: string; control?: FieldControlProps } = $props();
</script>

<Field.Root {...field} data-testid="field">
	<Field.Label data-testid="label"><text>Name</text></Field.Label>
	<Field.Control data-testid="control" bind:value required {...control} />
	<Field.Error data-testid="missing" match="valueMissing">Enter a name</Field.Error>
	<Field.Error data-testid="error" match="customError" />
	<Field.Validity>
		{#snippet children({ state })}
			<text data-testid="validity"
				>{state.validity.valid === null ? "?" : state.validity.valid ? "valid" : "invalid"}</text
			>
		{/snippet}
	</Field.Validity>
</Field.Root>
<text data-testid="value">{value ?? "none"}</text>
<Field.Root>
	{#snippet children({ state })}
		<Field.Label data-testid="switch-label">
			<text>Updates</text>
			<Switch.Root data-testid="switch"><Switch.Thumb><text>o</text></Switch.Thumb></Switch.Root>
			<Button data-testid="why"><text>?</text></Button>
		</Field.Label>
		<text data-testid="switch-state"
			>{state.filled ? "on" : "off"}{state.touched ? " touched" : ""}{state.dirty
				? " dirty"
				: ""}</text
		>
	{/snippet}
</Field.Root>
