<!-- The conformance wrapper of Menu.Viewport: a Popup, and a Trigger the Root is open for from the first render. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} level="popup" withTrigger triggerId="wrapper-trigger"
	>{@render children()}</MenuRootWrapper
>
