<script lang="ts">
	import { keepPage, Menu, type MenuTriggerProps, Toolbar } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Toolbar.Root class="toolbar">
		<Toolbar.Button data-testid="bold"><text>Bold</text></Toolbar.Button>
		<Menu.Root>
			<Toolbar.Button data-testid="trigger">
				{#snippet render({ props })}
					<Menu.Trigger {...props as MenuTriggerProps}><text>Align</text></Menu.Trigger>
				{/snippet}
			</Toolbar.Button>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup class="popup" data-testid="popup">
						{#each ["Left", "Center", "Right"] as side (side)}
							<Menu.Item
								class="item"
								label={side}
								data-testid={side}
								ontap={() => void log.push(side)}
							>
								<text>{side}</text>
							</Menu.Item>
						{/each}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
		<Toolbar.Button data-testid="link"><text>Link</text></Toolbar.Button>
	</Toolbar.Root>
</scroll-view>

<style>
	:global {
		.toolbar {
			display: flex;
			flex-direction: row;
			height: 44px;
		}
		.popup {
			background-color: white;
		}
		.item {
			height: 44px;
		}
	}
</style>
