<!-- A popover's trigger rendered as a switch: one press opens the popover and turns the switch on. -->
<script lang="ts">
	import { Popover, Switch } from "../../../../src/index.js";

	let { changes = [] }: { changes?: string[] } = $props();
</script>

<Popover.Root onOpenChange={(open) => changes.push(`popover ${open}`)}>
	<Popover.Trigger data-testid="both">
		{#snippet render({ props })}
			<Switch.Root {...props} onCheckedChange={(checked) => changes.push(`switch ${checked}`)} />
		{/snippet}
	</Popover.Trigger>
</Popover.Root>
