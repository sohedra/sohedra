<!-- A collapsible as a page renders it, for the axe checks. -->
<script lang="ts">
	import { Collapsible } from "#lib/components/collapsible/index.js";

	let {
		open = false,
		keepMounted = false,
		disabled = false,
	}: { open?: boolean; keepMounted?: boolean; disabled?: boolean } = $props();
</script>

<Collapsible.Root defaultOpen={open} {disabled}>
	<Collapsible.Trigger>Details</Collapsible.Trigger>
	<Collapsible.Panel {keepMounted}>The details.</Collapsible.Panel>
</Collapsible.Root>
