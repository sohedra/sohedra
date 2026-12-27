<script lang="ts">
	import { keepPage, Select } from "../../../../src/index.js";
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Select.Root>
		<Select.Trigger class="trigger" data-testid="trigger">
			{#snippet children({ state })}
				<text>Size: {state.value ?? "none"}, {state.open ? "open" : "closed"}</text>
			{/snippet}
		</Select.Trigger>
		<Select.Icon data-testid="own-icon">
			{#snippet children({ state })}{state.open ? "-" : "+"}{/snippet}
		</Select.Icon>
		<Select.Portal>
			<Select.Positioner>
				<Select.Popup data-testid="popup">
					<Select.List>
						{#each ["Small", "Large"] as size (size)}
							<Select.Item class="size" value={size} data-testid={size}>
								{#snippet children({ state })}
									<text>{size}{state.selected ? ", yours" : ""}</text>
								{/snippet}
							</Select.Item>
						{/each}
					</Select.List>
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</scroll-view>

<style>
	:global {
		.trigger {
			height: 40px;
		}
		.size {
			height: 44px;
		}
	}
</style>
