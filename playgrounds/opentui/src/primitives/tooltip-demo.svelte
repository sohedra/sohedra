<script lang="ts">
	import { Tooltip } from "@sohedra/primitives-opentui/tooltip";

	const buttons = [
		{ name: "Bold", keys: "Ctrl+B" },
		{ name: "Italic", keys: "Ctrl+I" },
	];
</script>

<Tooltip.Provider>
	<box flexDirection="row" gap={1} marginTop={1}>
		{#each buttons as { name, keys } (name)}
			<Tooltip.Root>
				<Tooltip.Trigger border focusedBorderColor="#38bdf8"><text>{name}</text></Tooltip.Trigger>
				<Tooltip.Portal>
					<Tooltip.Positioner>
						<Tooltip.Popup backgroundColor="#1e293b" paddingLeft={1} paddingRight={1}
							><text>{keys}</text></Tooltip.Popup
						>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		{/each}
	</box>
</Tooltip.Provider>
