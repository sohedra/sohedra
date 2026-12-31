<script lang="ts">
	import { Button, keepPage, Popover } from "../../../../src/index.js";
	import AppButton from "./app-button.svelte";

	let { log = [] }: { log?: string[] } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Popover.Root>
		<Popover.Trigger>
			{#snippet render({ props, state })}
				<AppButton {...props} data-testid="trigger">Share {state.open ? "▲" : "▼"}</AppButton>
			{/snippet}
		</Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner>
				{#snippet children({ state })}
					<Popover.Popup data-testid="popup">
						<text data-testid="side">{state.side}</text>
						<Popover.Title data-testid="title">
							{#snippet render({ props })}
								<text {...props}>Share</text>
							{/snippet}
						</Popover.Title>
						<Popover.Close ontap={() => void log.push("done")}>
							{#snippet render({ props })}
								<AppButton {...props} data-testid="done">Done</AppButton>
							{/snippet}
						</Popover.Close>
						<Popover.Close class="row" data-testid="row">
							<text>Close, or</text>
							<Button data-testid="undo" oncatchtap={() => void log.push("undo")}>
								<text>Undo</text>
							</Button>
						</Popover.Close>
					</Popover.Popup>
				{/snippet}
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
</scroll-view>

<style>
	:global(.row) {
		height: 44px;
	}
</style>
