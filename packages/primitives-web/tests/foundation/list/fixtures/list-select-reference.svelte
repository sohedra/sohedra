<!--
  A Select whose Popup holds a button before its List: the button is the popup's first tabbable
  element, so it is what the popup's initial focus picks, and pressing it selects Blueberry.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";

	let value: string | null = $state(null);
</script>

<Select.Root bind:value>
	<Select.Trigger><Select.Value placeholder="Fruit" /></Select.Trigger>
	<Select.Portal>
		<Select.Positioner alignItemWithTrigger={false}>
			<Select.Popup>
				<button type="button" onclick={() => (value = "Blueberry")}>Pick Blueberry</button>
				<Select.List>
					{#each ["Apple", "Blueberry", "Watermelon", "Banana"] as label (label)}
						<Select.Item value={label}>{label}</Select.Item>
					{/each}
				</Select.List>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
