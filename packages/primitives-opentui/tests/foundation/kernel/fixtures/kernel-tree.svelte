<!-- Boxes a platform test reads: `first`, then `outer` holding `inner`, each focusable. -->
<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	let { nodes }: { nodes: Record<string, OpenTUIElement> } = $props();
</script>

<box focusable={true} {@attach (node) => void (nodes["first"] = node)}></box>
<box focusable={true} {@attach (node) => void (nodes["outer"] = node)}>
	<box focusable={true} {@attach (node) => void (nodes["inner"] = node)}></box>
</box>
