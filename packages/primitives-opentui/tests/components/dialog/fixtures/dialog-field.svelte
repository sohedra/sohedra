<!-- An app's own field: a label beside a control in a box. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	let { label, children }: { label: string; children: Snippet } = $props();
</script>

<box flexDirection="row" gap={1} height={1}>
	<text>{label}</text>
	<box minWidth={12}>{@render children()}</box>
</box>
