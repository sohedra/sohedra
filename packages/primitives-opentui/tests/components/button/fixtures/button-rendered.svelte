<!-- Parts rendered as the app's button: a number field's stepper, and a popover's trigger that is off. -->
<script lang="ts">
	import { Button, NumberField, Popover } from "../../../../src/index.js";

	let { log = [], max }: { log?: string[]; /** The most the number may be. */ max?: number } =
		$props();
</script>

<Button id="before"><text>Before</text></Button>
<NumberField.Root defaultValue={1} {max} onValueChange={(value) => void log.push(`size:${value}`)}>
	<NumberField.Increment id="up">
		{#snippet render({ props })}
			<Button {...props} focusableWhenDisabled><text>+</text></Button>
		{/snippet}
	</NumberField.Increment>
</NumberField.Root>
<Popover.Root onOpenChange={(open) => void log.push(`more:${open}`)}>
	<Popover.Trigger id="more" disabled>
		{#snippet render({ props })}
			<Button {...props} focusableWhenDisabled><text>More</text></Button>
		{/snippet}
	</Popover.Trigger>
</Popover.Root>
<Button id="after"><text>After</text></Button>
