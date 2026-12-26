<!-- A code of four digits in a form, and what the form was sent. -->
<script lang="ts">
	import { Button, Field, Form, OTPField, type OTPFieldRootProps } from "../../../../src/index.js";

	let { value = $bindable(), length = 4, ...root }: Partial<OTPFieldRootProps> = $props();

	let sent = $state("nothing");
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="code">
		<Field.Label id="label"><text>Code</text></Field.Label>
		<OTPField.Root id="root" flexDirection="row" gap={1} bind:value {length} {...root}>
			{#each { length } as _, index (index)}
				<OTPField.Input id={`slot-${index}`} minWidth={1} minHeight={1} />
			{/each}
		</OTPField.Root>
		<Field.Error id="missing" match="valueMissing">Enter the code</Field.Error>
		<Field.Error id="incomplete" match="patternMismatch">Some digits are missing</Field.Error>
	</Field.Root>
	<Button id="submit" type="submit"><text>Send</text></Button>
	<Button id="reset" type="reset"><text>Clear</text></Button>
</Form>
<text id="value">{value || "none"}</text>
<text id="sent">{sent}</text>
