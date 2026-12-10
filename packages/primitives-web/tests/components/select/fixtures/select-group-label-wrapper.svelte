<!-- The conformance wrapper of Select.GroupLabel: an open Root > Group. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Select } from "#lib/components/select/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Select.Root open>
	<Select.Group>{@render children()}</Select.Group>
</Select.Root>
