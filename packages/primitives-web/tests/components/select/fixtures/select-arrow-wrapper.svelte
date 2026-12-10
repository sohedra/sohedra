<!--
  The conformance wrapper of Select.Arrow and the scroll arrows: an open Root > Positioner, with no
  Portal, so the server renders the part.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Select } from "#lib/components/select/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Select.Root open>
	<Select.Positioner alignItemWithTrigger={false}>{@render children()}</Select.Positioner>
</Select.Root>
