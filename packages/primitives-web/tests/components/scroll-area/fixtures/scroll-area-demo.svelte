<!--
  The canonical ScrollArea: a Root with a Viewport, the viewport's children (`contentStyle`: a
  sized `<div>`; `contentProps`: a Content around it), the `scrollbars` (each with a Thumb unless
  `thumb: false`) and an optional Corner. `display` wraps the tree in a `<div>` with that display;
  `direction` puts it in a DirectionProvider. `viewportMounted` and `contentMounted` mount and
  unmount those parts. `onProbeCommit` renders a probe that calls it whenever what it reads from
  the root's store changes.
-->
<script lang="ts" module>
	export interface ScrollbarSpec {
		orientation: "vertical" | "horizontal";
		props?: Record<string, unknown>;
		/** The Thumb's props; `false` leaves the Thumb out. */
		thumb?: Record<string, unknown> | false;
	}
</script>

<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { ScrollArea } from "#lib/components/scroll-area/index.js";

	import ScrollAreaContextProbe from "./scroll-area-context-probe.svelte";

	let {
		rootProps = {},
		viewportProps = {},
		viewportStyle = "width: 100%; height: 100%",
		viewportMounted = true,
		contentStyle,
		contentProps,
		contentMounted = true,
		scrollbars = [],
		cornerProps,
		display,
		direction,
		onProbeCommit,
	}: {
		rootProps?: Record<string, unknown>;
		viewportProps?: Record<string | symbol, unknown>;
		viewportStyle?: string;
		viewportMounted?: boolean;
		/** The style of the `<div>` in the viewport (or in the Content); none without it. */
		contentStyle?: string;
		contentProps?: Record<string | symbol, unknown>;
		contentMounted?: boolean;
		scrollbars?: ScrollbarSpec[];
		cornerProps?: Record<string, unknown>;
		display?: string;
		direction?: "ltr" | "rtl";
		onProbeCommit?: () => void;
	} = $props();
</script>

{#snippet sizedDiv()}
	{#if contentStyle !== undefined}<div style={contentStyle}></div>{/if}
{/snippet}

{#snippet area()}
	<ScrollArea.Root {...rootProps}>
		{#if viewportMounted}
			<ScrollArea.Viewport data-testid="viewport" style={viewportStyle} {...viewportProps}>
				{#if contentProps}
					{#if contentMounted}
						<ScrollArea.Content {...contentProps}>{@render sizedDiv()}</ScrollArea.Content>
					{/if}
				{:else}
					{@render sizedDiv()}
				{/if}
			</ScrollArea.Viewport>
		{/if}
		{#each scrollbars as scrollbar (scrollbar.orientation)}
			<ScrollArea.Scrollbar orientation={scrollbar.orientation} {...scrollbar.props}>
				{#if scrollbar.thumb !== false}<ScrollArea.Thumb {...scrollbar.thumb} />{/if}
			</ScrollArea.Scrollbar>
		{/each}
		{#if cornerProps}<ScrollArea.Corner {...cornerProps} />{/if}
		{#if onProbeCommit}<ScrollAreaContextProbe onCommit={onProbeCommit} />{/if}
	</ScrollArea.Root>
{/snippet}

{#snippet placed()}
	{#if display !== undefined}
		<div style="display: {display}">{@render area()}</div>
	{:else}
		{@render area()}
	{/if}
{/snippet}

{#if direction !== undefined}
	<DirectionProvider {direction}>{@render placed()}</DirectionProvider>
{:else}
	{@render placed()}
{/if}
