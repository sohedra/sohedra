<!-- The conformance wrapper of Select.ItemText and Select.ItemIndicator: an open Root > Item. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Select } from "#lib/components/select/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Select.Root open>
	<Select.Item>{@render children()}</Select.Item>
</Select.Root>
