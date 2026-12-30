<script lang="ts">
	import { Field } from "@sohedra/primitives-opentui/field";
	import { Form } from "@sohedra/primitives-opentui/form";
	import { OTPField } from "@sohedra/primitives-opentui/otp-field";

	import { showFocus } from "../show-focus.js";

	let sent = $state("");
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="code">
		<Field.Label><text>Code</text></Field.Label>
		<OTPField.Root length={6} autoSubmit flexDirection="row" gap={1}>
			{#each { length: 6 } as _, index (index)}
				<OTPField.Input {@attach showFocus}>
					{#snippet children({ state })}
						<text>{state.value || (state.active ? "▁" : "·")}</text>
					{/snippet}
				</OTPField.Input>
			{/each}
		</OTPField.Root>
	</Field.Root>
</Form>
<text>{sent || "Nothing sent"}</text>
