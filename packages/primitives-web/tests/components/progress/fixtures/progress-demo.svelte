<!--
  The canonical Progress: a Root with every prop the test passes and the parts it asks for (`label`,
  `withValue`: `value`, `withIndicator`: `track` and `indicator`, a span with `indicatorAsSpan`).
  `onValueChildren` gets the arguments of Progress.Value's `children`.
-->
<script lang="ts">
	import { Progress } from "#lib/components/progress/index.js";

	type DemoProps = Progress.Root.Props & {
		label?: string | undefined;
		withValue?: boolean;
		withIndicator?: boolean;
		indicatorAsSpan?: boolean;
		onValueChildren?: ((formattedValue: string | null, value: number | null) => void) | undefined;
	};

	let {
		label,
		withValue = false,
		withIndicator = false,
		indicatorAsSpan = false,
		onValueChildren,
		...rootProps
	}: DemoProps = $props();
</script>

<Progress.Root {...rootProps}>
	{#if label}
		<Progress.Label data-testid="label">{label}</Progress.Label>
	{/if}
	{#if onValueChildren}
		<Progress.Value data-testid="value">
			{#snippet children({ formattedValue, value })}
				{onValueChildren(formattedValue, value)}
			{/snippet}
		</Progress.Value>
	{:else if withValue}
		<Progress.Value data-testid="value" />
	{/if}
	{#if withIndicator}
		<Progress.Track data-testid="track">
			{#if indicatorAsSpan}
				<Progress.Indicator data-testid="indicator">
					{#snippet render({ props })}<span {...props}></span>{/snippet}
				</Progress.Indicator>
			{:else}
				<Progress.Indicator data-testid="indicator" />
			{/if}
		</Progress.Track>
	{/if}
</Progress.Root>
