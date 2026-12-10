<!-- The conformance wrapper of Select.Positioner: an open Root > Portal. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Select } from "#lib/components/select/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Select.Root open>
	<Select.Portal>{@render children()}</Select.Portal>
</Select.Root>
