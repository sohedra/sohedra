<script lang="ts">
	import type { LynxElements } from "@sohedra/svelte-lynx";

	import { Button, Field, Form } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<Form onFormSubmit={(values) => void log.push(`submit ${JSON.stringify(values)}`)}>
	<Field.Root name="note" validationMode="onChange">
		<Field.Label data-testid="label"><text>Note</text></Field.Label>
		<Field.Control data-testid="note" confirm-type={undefined} required>
			{#snippet render({ props })}
				<!-- Boundary: a text area takes what a text field does, and lines. -->
				<textarea {...props as LynxElements["textarea"]} maxlines={5}></textarea>
			{/snippet}
		</Field.Control>
		<Field.Error data-testid="missing" match="valueMissing">Write a note</Field.Error>
	</Field.Root>
	<Button data-testid="submit" type="submit"><text>Send</text></Button>
</Form>
