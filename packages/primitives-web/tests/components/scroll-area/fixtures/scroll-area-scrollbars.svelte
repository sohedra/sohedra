<!--
  A scroll area with an optional viewport (`viewportProps`; without it no viewport is mounted),
  its content (a `<div style={contentStyle}>`, or `snapItems` 200px wide snap points in a flex
  row), the `scrollbars` (each with a thumb when it has `thumb` props) and an optional corner.
  The demo cannot do the first: it always mounts a viewport. `rtl` puts it in a DirectionProvider.
-->
<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { ScrollArea } from "#lib/components/scroll-area/index.js";

	interface ScrollbarSpec {
		props?: Record<string, unknown>;
		thumb?: Record<string, unknown>;
	}

	let {
		rootProps = {},
		viewportProps,
		contentStyle,
		snapItems = 0,
		scrollbars = [],
		corner = false,
		rtl = false,
	}: {
		rootProps?: Record<string, unknown>;
		viewportProps?: Record<string, unknown>;
		contentStyle?: string;
		snapItems?: number;
		scrollbars?: ScrollbarSpec[];
		corner?: boolean;
		rtl?: boolean;
	} = $props();
</script>

{#snippet area()}
	<ScrollArea.Root {...rootProps}>
		{#if viewportProps}
			<ScrollArea.Viewport {...viewportProps}>
				{#if contentStyle !== undefined}
					<div style={contentStyle}></div>
				{/if}
				{#if snapItems > 0}
					<div style="display: flex">
						{#each { length: snapItems }, index (index)}
							<div
								style="flex-shrink: 0; width: 200px; height: 100px; scroll-snap-align: start"
							></div>
						{/each}
					</div>
				{/if}
			</ScrollArea.Viewport>
		{/if}
		{#each scrollbars as scrollbar, index (index)}
			<ScrollArea.Scrollbar {...scrollbar.props}>
				{#if scrollbar.thumb}
					<ScrollArea.Thumb {...scrollbar.thumb} />
				{/if}
			</ScrollArea.Scrollbar>
		{/each}
		{#if corner}
			<ScrollArea.Corner />
		{/if}
	</ScrollArea.Root>
{/snippet}

{#if rtl}
	<DirectionProvider direction="rtl">{@render area()}</DirectionProvider>
{:else}
	{@render area()}
{/if}
