<script lang="ts">
	import { keepPage, Select } from "../../../../src/index.js";
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Select.Root>
		<Select.Trigger data-testid="trigger"><Select.Value placeholder="Size" /></Select.Trigger>
		<Select.Positioner class="sizes">
			{#each ["Small", "Medium"] as size (size)}
				<Select.Item class="size" value={size} data-testid={size}>
					<Select.ItemText>{size}</Select.ItemText>
				</Select.Item>
			{/each}
		</Select.Positioner>
	</Select.Root>
</scroll-view>

<style>
	:global {
		.sizes {
			background-color: white;
		}
		.size {
			height: 44px;
		}
	}
</style>
