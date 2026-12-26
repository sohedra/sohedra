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

<Field.Root {...field} id="field">
	<Field.Label id="label"><text>Name</text></Field.Label>
	<Field.Control id="control" width={20} bind:value required {...control} />
	<Field.Error id="missing" match="valueMissing">Enter a name</Field.Error>
	<Field.Error id="error" match="customError" />
	<Field.Validity>
		{#snippet children({ state })}
			<text id="validity"
				>{state.validity.valid === null ? "?" : state.validity.valid ? "valid" : "invalid"}</text
			>
		{/snippet}
	</Field.Validity>
</Field.Root>
<text id="value">{value ?? "none"}</text>
<Field.Root>
	{#snippet children({ state })}
		<Field.Label id="switch-label">
			<text>Updates</text>
			<Switch.Root id="switch"><Switch.Thumb><text>o</text></Switch.Thumb></Switch.Root>
			<Button id="why"><text>?</text></Button>
		</Field.Label>
		<text id="switch-state"
			>{state.filled ? "on" : "off"}{state.touched ? " touched" : ""}{state.dirty
				? " dirty"
				: ""}</text
		>
	{/snippet}
</Field.Root>
