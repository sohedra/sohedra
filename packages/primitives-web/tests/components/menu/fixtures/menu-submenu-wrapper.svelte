<!-- The conformance wrapper of Menu.SubmenuTrigger: a SubmenuRoot in an open menu's List. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} level="submenu">{@render children()}</MenuRootWrapper>
