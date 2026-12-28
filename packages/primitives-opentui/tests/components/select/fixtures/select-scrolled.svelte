<script lang="ts">
	import { Select } from "../../../../src/index.js";

	let { log: _log, modal = true }: { log?: string[]; modal?: boolean } = $props();
</script>

<scrollbox id="page" width="100%" height="100%">
	{#each { length: 3 }, index (index)}<text>Setting {index}</text>{/each}
	<Select.Root {modal}>
		<Select.Trigger id="trigger" width={8}><Select.Value placeholder="Theme" /></Select.Trigger>
		<Select.Portal>
			<Select.Positioner side="right" sticky>
				{#snippet children({ state })}
					<Select.Popup id="popup">
						<text id="place">{state.anchorHidden ? "out of sight" : "in sight"}</text>
						<Select.List id="list" height={3} width={10}>
							{#each { length: 12 }, index (index)}
								<Select.Item id={`item ${index}`} value={index}>
									<Select.ItemText>Theme {index}</Select.ItemText>
								</Select.Item>
							{/each}
						</Select.List>
					</Select.Popup>
				{/snippet}
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
	{#each { length: 40 }, index (index)}<text>Setting {index + 3}</text>{/each}
</scrollbox>
