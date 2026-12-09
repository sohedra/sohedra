<!-- The conformance wrapper of ContextMenu.Trigger: a Root that is open unless the props say `open: false`. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { ContextMenu } from "#lib/components/context-menu/index.js";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<ContextMenu.Root open={partProps.open !== false}>{@render children()}</ContextMenu.Root>
