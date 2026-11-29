<!--
  The conformance wrapper of Select.Label: a closed Root with the label before its Trigger, and a
  Portal > Positioner.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Select } from "#lib/components/select/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Select.Root>
	{@render children()}
	<Select.Trigger />
	<Select.Portal><Select.Positioner /></Select.Portal>
</Select.Root>
