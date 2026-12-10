<!--
  The conformance wrapper of Menu.Trigger: a Root open for the trigger with id "conformance-trigger"
  (the part's id), so the trigger shows the open state from the server render on.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} triggerId="conformance-trigger">{@render children()}</MenuRootWrapper>
