<script lang="ts">
	import { keepPage, Select } from "../../../../src/index.js";
</script>

<view data-testid="page" class="page" onlayoutchange={keepPage}>
	{#each ["from", "to"] as end (end)}
		<Select.Root modal={false}>
			<Select.Trigger class="trigger" data-testid={end} accessibility-label={end}>
				<Select.Value placeholder={end} />
			</Select.Trigger>
			<Select.Portal>
				<Select.Positioner>
					<Select.Popup class="popup" data-testid={`${end}-popup`}>
						<Select.Item value="istanbul" label="Istanbul">
							<Select.ItemText>Istanbul</Select.ItemText>
						</Select.Item>
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	{/each}
</view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.trigger {
			height: 48px;
			margin: 12px;
			border-radius: 12px;
			background-color: #f1f3f5;
		}
		.popup {
			padding: 8px;
			border-radius: 16px;
			background-color: white;
		}
	}
</style>
