<script lang="ts">
	import { keepPage, Select, Toolbar } from "../../../../src/index.js";

	let { isOff = false }: { isOff?: boolean } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Toolbar.Root class="toolbar">
		<Toolbar.Button data-testid="bold"><text>Bold</text></Toolbar.Button>
		<Select.Root disabled={isOff}>
			<Select.Label class="label" data-testid="label"><text>Font</text></Select.Label>
			<Toolbar.Button disabled={isOff} data-testid="trigger">
				{#snippet render({ props })}
					<Select.Trigger {...props}>
						<Select.Value data-testid="value" placeholder="Font" />
					</Select.Trigger>
				{/snippet}
			</Toolbar.Button>
			<Select.Portal>
				<Select.Positioner>
					<Select.Popup class="fonts" data-testid="popup">
						{#each ["Serif", "Sans", "Mono"] as font (font)}
							<Select.Item class="item" value={font} data-testid={font}>
								<Select.ItemText>{font}</Select.ItemText>
							</Select.Item>
						{/each}
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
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
		.label {
			align-self: center;
		}
		.fonts {
			background-color: white;
		}
		.item {
			height: 44px;
		}
	}
</style>
