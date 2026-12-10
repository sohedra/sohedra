<!--
  The conformance wrapper of Select.Clear and Select.Empty: a filterable, open Root whose query
  stays "query" (a Clear press can't empty it) and which has no items, so both show, beside an Input
  in its Popup. Clear's state comes from the Root: the harness gives `disabled` to the wrapper.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Select } from "#lib/components/select/index.js";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Select.FilterProvider bind:value={() => "query", () => {}}>
	<Select.Root open disabled={partProps.disabled === true}>
		<Select.Portal>
			<Select.Positioner>
				<Select.Popup aria-label="Options">
					<Select.Input aria-label="Filter" />
					{@render children()}
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</Select.FilterProvider>
