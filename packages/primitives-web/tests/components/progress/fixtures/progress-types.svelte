<!--
  Not rendered: `pnpm check` types it, so Progress's public types resolve and keep their shapes.
  The demo can't hold the `@ts-expect-error` lines.
-->
<script lang="ts">
	import { Progress, type ProgressRootProps } from "#lib/index.js";

	const rootProps: Progress.Root.Props = {
		value: null,
		locale: ["de-DE"],
		format: { style: "decimal" },
		getAriaValueText: (formattedValue: string, value: number | null) =>
			value === null ? "Waiting" : formattedValue,
	};
	const flatProps: ProgressRootProps = rootProps;
	const status: Progress.Status = "indeterminate";
	// @ts-expect-error `value` is required
	const missing: Progress.Root.Props = {};
	void [flatProps, status, missing];
</script>

<Progress.Root {...rootProps}>
	<Progress.Label>Upload</Progress.Label>
	<Progress.Value>
		{#snippet children({ formattedValue, value, state })}
			{state.status}: {formattedValue} ({value ?? "?"})
		{/snippet}
	</Progress.Value>
	<Progress.Track class={(state: Progress.Track.State) => state.status}>
		<Progress.Indicator />
	</Progress.Track>
</Progress.Root>
