<!--
  A filter part in the open popup of a select without Select.FilterProvider, which the filterable
  fixture always has: the part must refuse to render there.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";

	let { part }: { part: "Input" | "Clear" | "Empty" } = $props();
</script>

<Select.Root open>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup>
				{#if part === "Input"}
					<Select.Input aria-label="Filter" />
				{:else if part === "Clear"}
					<Select.Clear />
				{:else}
					<Select.Empty />
				{/if}
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
