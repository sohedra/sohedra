<!--
  A part rendered inside Combobox.Root but outside the part that provides the context it needs:
  GroupLabel without a Group, ItemIndicator without an Item, Arrow without a Positioner,
  Positioner without a Portal, and ChipRemove in the Chips of a multiple root without a Chip.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		part,
	}: { part: "group-label" | "item-indicator" | "arrow" | "positioner" | "chip-remove" } = $props();
</script>

{#if part === "chip-remove"}
	<Combobox.Root multiple>
		<Combobox.Chips>
			<Combobox.ChipRemove />
		</Combobox.Chips>
	</Combobox.Root>
{:else}
	<Combobox.Root open>
		{#if part === "group-label"}
			<Combobox.GroupLabel />
		{:else if part === "item-indicator"}
			<Combobox.ItemIndicator />
		{:else if part === "arrow"}
			<Combobox.Arrow />
		{:else}
			<Combobox.Positioner />
		{/if}
	</Combobox.Root>
{/if}
