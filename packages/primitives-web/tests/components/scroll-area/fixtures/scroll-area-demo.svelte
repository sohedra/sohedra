<!--
  The canonical ScrollArea: a Root with a Viewport, its children, the `scrollbars` (each with a
  Thumb unless `thumb: false`) and an optional Corner. Each prop's comment says what it adds.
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
		contentVisibility,
		direction,
		onProbeCommit,
	}: {
		rootProps?: Record<string, unknown>;
		viewportProps?: Record<string | symbol, unknown>;
		viewportStyle?: string;
		/** Mounts and unmounts the Viewport. */
		viewportMounted?: boolean;
		/** The style of the `<div>` in the viewport (or in the Content); none without it. */
		contentStyle?: string;
		/** Wraps the viewport's `<div>` in a Content with these props. */
		contentProps?: Record<string | symbol, unknown>;
		/** Mounts and unmounts the Content. */
		contentMounted?: boolean;
		scrollbars?: ScrollbarSpec[];
		cornerProps?: Record<string, unknown>;
		/** Wraps the tree in a `<div>` with this display. */
		display?: string;
		/** Wraps the tree in a `<div data-testid="container">` with this `content-visibility`. */
		contentVisibility?: string;
		/** Puts the tree in a DirectionProvider. */
		direction?: "ltr" | "rtl";
		/** Renders a probe that calls it whenever what it reads from the root's store changes. */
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
	{:else if contentVisibility !== undefined}
		<div data-testid="container" style="content-visibility: {contentVisibility}">
			{@render area()}
		</div>
	{:else}
		{@render area()}
	{/if}
{/snippet}

{#if direction !== undefined}
	<DirectionProvider {direction}>{@render placed()}</DirectionProvider>
{:else}
	{@render placed()}
{/if}
