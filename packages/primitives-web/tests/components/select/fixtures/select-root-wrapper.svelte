<!--
  The conformance wrapper of the parts that sit right in Select.Root (Trigger, Value, Icon,
  Backdrop, Portal, Item, Group, Separator): a Root that is open unless the props say `open: false`.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Select } from "#lib/components/select/index.js";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Select.Root open={partProps.open !== false}>{@render children()}</Select.Root>
