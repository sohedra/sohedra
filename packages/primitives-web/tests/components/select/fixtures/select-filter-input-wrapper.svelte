<!-- The conformance wrapper of Select.Input: a filterable, open Root > Portal > Positioner > Popup. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Select } from "#lib/components/select/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Select.FilterProvider>
	<Select.Root open>
		<Select.Portal>
			<Select.Positioner>
				<Select.Popup aria-label="Options">{@render children()}</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</Select.FilterProvider>
