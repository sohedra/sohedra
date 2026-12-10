<!--
  The canonical Meter: a Root with every prop the test passes and the parts it asks for (`label`,
  `withValue`: `value`, `withIndicator`: `indicator`). `onValueChildren` gets the arguments of
  Meter.Value's `children`.
-->
<script lang="ts">
	import { Meter } from "#lib/components/meter/index.js";

	type DemoProps = Meter.Root.Props & {
		label?: string | undefined;
		withValue?: boolean;
		withIndicator?: boolean;
		onValueChildren?: ((formattedValue: string, value: number) => void) | undefined;
	};

	let {
		label,
		withValue = false,
		withIndicator = false,
		onValueChildren,
		...rootProps
	}: DemoProps = $props();
</script>

<Meter.Root {...rootProps}>
	{#if label}
		<Meter.Label>{label}</Meter.Label>
	{/if}
	{#if onValueChildren}
		<Meter.Value data-testid="value">
			{#snippet children({ formattedValue, value })}
				{onValueChildren(formattedValue, value)}
			{/snippet}
		</Meter.Value>
	{:else if withValue}
		<Meter.Value data-testid="value" />
	{/if}
	{#if withIndicator}
		<Meter.Track>
			<Meter.Indicator data-testid="indicator" />
		</Meter.Track>
	{/if}
</Meter.Root>
