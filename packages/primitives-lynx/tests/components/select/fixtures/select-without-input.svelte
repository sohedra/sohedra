<script lang="ts">
	import { keepPage, Select } from "../../../../src/index.js";

	let { defaultOpen = false }: { defaultOpen?: boolean } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Select.FilterProvider>
		<Select.Root {defaultOpen}>
			<Select.Trigger data-testid="trigger"><Select.Value placeholder="City" /></Select.Trigger>
			<Select.Portal>
				<Select.Positioner>
					<Select.Popup>
						<Select.List>
							<Select.Item value="Oslo" label="Oslo">
								<Select.ItemText>Oslo</Select.ItemText>
							</Select.Item>
						</Select.List>
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	</Select.FilterProvider>
</scroll-view>
