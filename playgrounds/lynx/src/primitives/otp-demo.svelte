<script lang="ts">
	import { Field } from "@sohedra/primitives-lynx/field";
	import { Form } from "@sohedra/primitives-lynx/form";
	import { OTPField } from "@sohedra/primitives-lynx/otp-field";

	let sent = $state("");
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="code">
		<Field.Label style="margin-bottom: 8px"><text>Code</text></Field.Label>
		<OTPField.Root
			length={6}
			autoSubmit
			accessibility-label="Code"
			style="display: flex; flex-direction: row"
		>
			{#each { length: 6 } as _, index (index)}
				<OTPField.Input class="slot" />
			{/each}
		</OTPField.Root>
	</Field.Root>
</Form>
<text style="margin-top: 12px">{sent || "Nothing sent"}</text>

<style>
	:global(.slot) {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 48px;
		margin-right: 8px;
		border: 1px solid #a3a3a3;
		border-radius: 8px;
	}
	:global(.slot.ui-active) {
		border: 2px solid #ff3e00;
	}
</style>
