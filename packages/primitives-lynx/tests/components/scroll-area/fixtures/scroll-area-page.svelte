<script lang="ts">
	import {
		Button,
		DirectionProvider,
		ScrollArea,
		type ScrollAreaRootProps,
		type ScrollAreaRootState,
		type ScrollAreaViewportProps,
		type TextDirection,
	} from "../../../../src/index.js";

	let {
		direction = "ltr",
		viewport = {},
		hasViewport = true,
		...root
	}: {
		direction?: TextDirection;
		viewport?: ScrollAreaViewportProps;
		hasViewport?: boolean;
	} & ScrollAreaRootProps = $props();

	const saysState = (state: ScrollAreaRootState) =>
		Object.entries(state)
			.filter(([name, isOn]) => isOn && name !== "cornerHidden")
			.map(([name]) => name)
			.join(" ") || "nothing";
</script>

<view data-testid="page">
	<Button data-testid="translate" ontap={() => (direction = direction === "rtl" ? "ltr" : "rtl")}>
		<text>Translate</text>
	</Button>
	<DirectionProvider {direction}>
		<ScrollArea.Root class="box" data-testid="root" {...root}>
			{#snippet children({ state })}
				{#if hasViewport}
					<ScrollArea.Viewport class="rows" data-testid="viewport" {...viewport}>
						<ScrollArea.Content data-testid="content">
							{#each { length: 12 }, row (row)}<text>Row {row}</text>{/each}
						</ScrollArea.Content>
					</ScrollArea.Viewport>
				{/if}
				<text data-testid="state">{saysState(state)}</text>
			{/snippet}
		</ScrollArea.Root>
	</DirectionProvider>
</view>

<style>
	:global {
		.box {
			height: 100px;
		}
		.rows {
			height: 100%;
		}
		.box.ui-overflow-y-end {
			border-bottom: 1px solid #ced4da;
		}
	}
</style>
