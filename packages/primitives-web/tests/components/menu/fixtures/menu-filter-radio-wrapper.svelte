<!-- The conformance wrapper of Menu.RadioItem in a filterable menu: a RadioGroup holding "0" unless `checked: false`. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} filter level="radio">{@render children()}</MenuRootWrapper>
