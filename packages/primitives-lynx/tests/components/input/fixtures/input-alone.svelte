<script lang="ts">
	import { Form, Input, type InputProps } from "../../../../src/index.js";

	let { log, ...input }: InputProps & { log: string[] } = $props();
</script>

<Form onFormSubmit={(values) => void log.push(`submit ${JSON.stringify(values)}`)}>
	<Input
		data-testid="input"
		onValueChange={(value, { reason }) => void log.push(`${value} ${reason}`)}
		{...input}
	/>
</Form>
