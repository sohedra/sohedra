<!--
  An OTPField as a page has it: named by a Field.Label, four slots holding `value`, and an error
  shown while the field is invalid. `length` and `root` (more Root props) change the slots and the
  Root.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { OTPField } from "#lib/components/otp-field/index.js";
	import type { OTPFieldRootProps } from "#lib/components/otp-field/otp-field-types.js";

	let {
		label = "Verification code",
		value = "",
		length = 4,
		disabled = false,
		invalid = false,
		root = {},
	}: {
		label?: string;
		value?: string;
		length?: number;
		disabled?: boolean;
		invalid?: boolean;
		root?: Partial<OTPFieldRootProps> & Record<string, unknown>;
	} = $props();
</script>

<Field.Root {invalid} {disabled}>
	<Field.Label>{label}</Field.Label>
	<OTPField.Root {length} defaultValue={value} {...root}>
		{#each { length }, index (index)}
			<OTPField.Input />
		{/each}
	</OTPField.Root>
	<Field.Error match>Wrong code.</Field.Error>
</Field.Root>
