<!-- The conformance wrapper of Menu.SubmenuTrigger in a filterable SubmenuRoot. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} filter level="submenu">{@render children()}</MenuRootWrapper>
