<!-- The conformance wrapper of Select.Popup: an open Root > Portal > Positioner. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Select } from "#lib/components/select/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Select.Root open>
	<Select.Portal>
		<Select.Positioner alignItemWithTrigger={false}>{@render children()}</Select.Positioner>
	</Select.Portal>
</Select.Root>
