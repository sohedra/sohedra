<!-- Drawer.SwipeArea's conformance tree: a closed Drawer.Root (the original's `<Drawer.Root>{node}</Drawer.Root>`). -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Drawer } from "#lib/components/drawer/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Drawer.Root>{@render children()}</Drawer.Root>
