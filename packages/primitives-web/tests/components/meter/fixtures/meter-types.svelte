<!--
  Not rendered: `pnpm check` types it, so Meter's public types resolve and keep their shapes. The
  demo can't hold the `@ts-expect-error` lines.
-->
<script lang="ts">
	import { Meter, type MeterRootProps } from "#lib/index.js";

	const rootProps: Meter.Root.Props = {
		value: 30,
		min: 0,
		max: 50,
		locale: new Intl.Locale("de-DE"),
		format: { style: "currency", currency: "EUR" },
		getAriaValueText: (formattedValue: string, value: number) => `${value}: ${formattedValue}`,
	};
	const flatProps: MeterRootProps = rootProps;
	// @ts-expect-error `value` is required
	const missing: Meter.Root.Props = {};
	void [flatProps, missing];
</script>

<Meter.Root {...rootProps}>
	<Meter.Label>Battery</Meter.Label>
	<Meter.Value>
		{#snippet children({ formattedValue, value })}{formattedValue} ({value.toFixed(1)}){/snippet}
	</Meter.Value>
	<Meter.Track class={(state: Meter.Track.State) => (state ? "track" : "")}>
		<Meter.Indicator />
	</Meter.Track>
</Meter.Root>
