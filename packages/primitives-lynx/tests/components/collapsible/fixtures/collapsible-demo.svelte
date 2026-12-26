<!-- A collapsible with a line of details, and whether its owner has it open. -->
<script lang="ts">
	import { Collapsible, type CollapsibleRootProps } from "../../../../src/index.js";

	let {
		open = $bindable(),
		keepMounted,
		triggerDisabled,
		...root
	}: CollapsibleRootProps & { keepMounted?: boolean; triggerDisabled?: boolean } = $props();
</script>

<Collapsible.Root bind:open {...root}>
	<Collapsible.Trigger data-testid="trigger" disabled={triggerDisabled}
		><text>Details</text></Collapsible.Trigger
	>
	<Collapsible.Panel data-testid="panel" {keepMounted}>
		<text>It ships on Monday</text>
	</Collapsible.Panel>
</Collapsible.Root>
<text data-testid="open">{open ? "open" : "closed"}</text>
