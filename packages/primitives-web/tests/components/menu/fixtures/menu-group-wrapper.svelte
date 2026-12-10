<!-- The conformance wrapper of Menu.GroupLabel: a Menu.Group. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Menu } from "#lib/components/menu/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Menu.Group>{@render children()}</Menu.Group>
