<script lang="ts">
	import { ContextMenu } from "@sohedra/primitives-opentui/context-menu";

	let last = $state("none");
</script>

<ContextMenu.Root>
	<ContextMenu.Trigger border width={34} height={6} alignSelf="flex-start"
		><text>Right-click here. Last: {last}</text></ContextMenu.Trigger
	>
	<ContextMenu.Portal>
		<ContextMenu.Positioner>
			<ContextMenu.Popup border backgroundColor="#1e293b" width={12}>
				{#each ["Copy", "Share", "Delete"] as action (action)}
					<ContextMenu.Item onPress={() => (last = action)}>
						{#snippet render({ props, state, children })}
							<box {...props} backgroundColor={state.highlighted ? "#334155" : undefined}>
								{@render children?.()}
							</box>
						{/snippet}
						<text>{action}</text>
					</ContextMenu.Item>
				{/each}
			</ContextMenu.Popup>
		</ContextMenu.Positioner>
	</ContextMenu.Portal>
</ContextMenu.Root>
