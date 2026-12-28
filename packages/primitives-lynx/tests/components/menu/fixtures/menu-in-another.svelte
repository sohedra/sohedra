<script lang="ts">
	import { ContextMenu, Menu } from "../../../../src/index.js";

	let { around }: { around: "submenu" | "context menu" } = $props();
</script>

{#snippet more()}
	<Menu.Root>
		<Menu.Trigger data-testid="trigger"><text>More</text></Menu.Trigger>
		<Menu.Portal data-testid="portal">
			<Menu.Positioner data-testid="positioner">
				<Menu.Popup data-testid="popup">
					<Menu.Item label="Pin"><text>Pin</text></Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

<view data-testid="page">
	{#if around === "context menu"}
		<ContextMenu.Root>
			<ContextMenu.Trigger><text>notes.txt</text>{@render more()}</ContextMenu.Trigger>
		</ContextMenu.Root>
	{:else}
		<Menu.Root defaultOpen>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.SubmenuRoot defaultOpen>
							<Menu.SubmenuTrigger label="Recent"><text>Recent</text></Menu.SubmenuTrigger>
							<Menu.Portal>
								<Menu.Positioner><Menu.Popup>{@render more()}</Menu.Popup></Menu.Positioner>
							</Menu.Portal>
						</Menu.SubmenuRoot>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	{/if}
</view>
