<script lang="ts">
	import { Select, Toolbar } from "../../../../src/index.js";

	let { disabled = false }: { log?: string[]; disabled?: boolean } = $props();
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Toolbar.Root gap={1}>
		<Toolbar.Button id="bold"><text>Bold</text></Toolbar.Button>
		<Select.Root>
			<Toolbar.Button {disabled}>
				{#snippet render({ props })}
					<Select.Trigger {...props} id="trigger">
						<Select.Value placeholder="Size" />
					</Select.Trigger>
				{/snippet}
			</Toolbar.Button>
			<Select.Portal>
				<Select.Positioner>
					<Select.Popup id="popup">
						{#each ["12", "14", "18"] as size (size)}
							<Select.Item value={size}>
								{#snippet children({ state })}
									<text>{state.highlighted ? "› " : "  "}{size}</text>
								{/snippet}
							</Select.Item>
						{/each}
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
		<Toolbar.Button id="link"><text>Link</text></Toolbar.Button>
	</Toolbar.Root>
</box>
