<!-- The conformance wrapper of Menu.RadioItem (`value="0"`): a RadioGroup right in an open Root, holding "0" unless the props say `checked: false`. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Menu } from "#lib/components/menu/index.js";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Menu.Root open>
	<Menu.RadioGroup value={partProps.checked === false ? "1" : "0"}
		>{@render children()}</Menu.RadioGroup
	>
</Menu.Root>
