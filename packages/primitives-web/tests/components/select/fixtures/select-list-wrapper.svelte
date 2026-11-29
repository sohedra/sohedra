<!-- The conformance wrapper of Select.List: an open Root > Portal > Positioner > a named Popup. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Select } from "#lib/components/select/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Select.Root open>
	<Select.Portal>
		<Select.Positioner alignItemWithTrigger={false}>
			<Select.Popup aria-label="Options">{@render children()}</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
