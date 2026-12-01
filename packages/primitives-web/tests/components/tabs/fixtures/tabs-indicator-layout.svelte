<!--
	The indicator's layouts: a fixed value, styled `tabs` (some as `<a>`), an optional scroller,
	`indicators` (the first one's states reported to `probe`), a stylesheet and a styled wrapper.
-->
<script lang="ts" module>
	export type IndicatorTab = {
		value: unknown;
		style?: string;
		testid?: string;
		text?: string;
		anchor?: boolean;
	};
</script>

<script lang="ts">
	import { Tabs } from "#lib/components/tabs/index.js";
	import type { TabsIndicatorState } from "#lib/components/tabs/tabs-types.js";

	let {
		value,
		rootProps = {},
		listProps = {},
		wrapperStyle,
		css,
		tabs = [],
		scroller,
		indicators = [{ "data-testid": "bubble" }],
		probe,
	}: {
		value: unknown;
		rootProps?: Record<string, unknown>;
		listProps?: Record<string, unknown>;
		wrapperStyle?: string;
		css?: string;
		tabs?: IndicatorTab[];
		scroller?: string;
		indicators?: Record<string, unknown>[];
		probe?: (state: TabsIndicatorState) => void;
	} = $props();
</script>

{#snippet tabParts()}
	{#each tabs as tab (tab.value)}
		{#if tab.anchor}
			<Tabs.Tab value={tab.value} nativeButton={false} style={tab.style} data-testid={tab.testid}>
				{#snippet render({ props, children })}
					<a {...props} href="#one">{@render children?.()}</a>
				{/snippet}
				{tab.text}
			</Tabs.Tab>
		{:else}
			<Tabs.Tab value={tab.value} style={tab.style} data-testid={tab.testid}>{tab.text}</Tabs.Tab>
		{/if}
	{/each}
{/snippet}

{#if css}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html `<style>${css}</style>`}
{/if}
<div style={wrapperStyle}>
	<Tabs.Root bind:value={() => value, () => {}} {...rootProps}>
		<Tabs.List {...listProps}>
			{#if scroller !== undefined}
				<div data-testid="scroller" style={scroller}>{@render tabParts()}</div>
			{:else}
				{@render tabParts()}
			{/if}
			{#each indicators as indicator, index (index)}
				{#if probe && index === 0}
					<Tabs.Indicator {...indicator}>
						{#snippet render({ props, state })}
							{probe(state)}
							<span {...props}></span>
						{/snippet}
					</Tabs.Indicator>
				{:else}
					<Tabs.Indicator {...indicator} />
				{/if}
			{/each}
		</Tabs.List>
	</Tabs.Root>
</div>
