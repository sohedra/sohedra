<script lang="ts">
	import { Button, keepPage, Menu } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Menu.Root>
		<Menu.Trigger class="trigger" data-testid="trigger">
			{#snippet children({ state })}
				<text>View {state.open ? "▲" : "▼"}</text>
				<Button data-testid="help" ontap={() => void log.push("help")}><text>?</text></Button>
			{/snippet}
		</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup data-testid="popup">
					<Menu.CheckboxItem class="item" label="Wrap" data-testid="Wrap">
						{#snippet children({ state })}
							<text>Wrap {state.checked ? "on" : "off"}</text>
						{/snippet}
					</Menu.CheckboxItem>
					<Menu.Item label="Copy" ontap={() => void log.push("Copy")}>
						{#snippet render({ props, children })}
							<view {...props} class="item" data-testid="own row">{@render children?.()}</view>
						{/snippet}
						<text>Copy</text>
					</Menu.Item>
					<Menu.Item label="Send" closeOnClick={false}>
						{#snippet render({ props })}
							<Button {...props} data-testid="own button" ontap={() => void log.push("Send")}>
								<text>Send</text>
							</Button>
						{/snippet}
					</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</scroll-view>

<style>
	:global {
		.trigger,
		.item {
			height: 44px;
		}
	}
</style>
