<!-- A code of four digits in a form, and what the form was sent. -->
<script lang="ts">
	import { Button, Field, Form, OTPField, type OTPFieldRootProps } from "../../../../src/index.js";

	let { value = $bindable(), length = 4, ...root }: Partial<OTPFieldRootProps> = $props();

	let sent = $state("nothing");
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="code">
		<Field.Label data-testid="label"><text>Code</text></Field.Label>
		<OTPField.Root data-testid="root" bind:value {length} {...root}>
			{#each { length } as _, index (index)}
				<OTPField.Input data-testid={`slot-${index}`} />
			{/each}
		</OTPField.Root>
		<Field.Error data-testid="missing" match="valueMissing">Enter the code</Field.Error>
		<Field.Error data-testid="incomplete" match="patternMismatch"
			>Some digits are missing</Field.Error
		>
	</Field.Root>
	<Button data-testid="submit" type="submit"><text>Send</text></Button>
	<Button data-testid="reset" type="reset"><text>Clear</text></Button>
</Form>
<text data-testid="value">{value || "none"}</text>
<text data-testid="sent">{sent}</text>
