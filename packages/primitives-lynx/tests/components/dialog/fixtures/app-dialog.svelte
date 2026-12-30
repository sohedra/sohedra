<script lang="ts">
	import type { Snippet } from "svelte";

	import { Button, Dialog, type DialogRootProps } from "../../../../src/index.js";

	let {
		label,
		children,
		footer,
		open = $bindable(),
		...root
	}: {
		label: string;
		children: Snippet;
		footer?: Snippet;
	} & Omit<DialogRootProps, "children"> = $props();
</script>

<Dialog.Root bind:open {...root}>
	<Dialog.Trigger>
		{#snippet render({ props, state, children })}
			<Button {...props} class="button" data-testid="trigger"
				>{@render children?.()}<text>{state.open ? "▲" : "▼"}</text></Button
			>
		{/snippet}
		<text>{label}</text>
	</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Backdrop class="shade" data-testid="backdrop" />
		<Dialog.Viewport class="center">
			<Dialog.Popup class="card" data-testid="popup">
				<view class="header">
					<Dialog.Title class="heading"><text>{label}</text></Dialog.Title>
					<Dialog.Close accessibility-label="Close">
						{#snippet render({ props })}
							<view {...props} class="cross" data-testid="cross"><text>×</text></view>
						{/snippet}
					</Dialog.Close>
				</view>
				<scroll-view class="body">{@render children()}</scroll-view>
				{@render footer?.()}
			</Dialog.Popup>
		</Dialog.Viewport>
	</Dialog.Portal>
</Dialog.Root>

<style>
	:global {
		.button,
		.cross {
			height: 44px;
		}
		.shade {
			background-color: rgba(0, 0, 0, 0.4);
		}
		.center {
			display: flex;
			align-items: center;
			justify-content: center;
		}
		.card {
			width: 340px;
			border-radius: 20px;
			background-color: white;
		}
		.header {
			display: flex;
			flex-direction: row;
			justify-content: space-between;
		}
		.body {
			max-height: 400px;
		}
	}
</style>
