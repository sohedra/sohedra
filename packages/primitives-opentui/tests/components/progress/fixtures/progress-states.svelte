<script lang="ts">
	import { Progress, type ProgressRootState } from "../../../../src/index.js";

	let {
		value,
		told,
	}: {
		log?: string[];
		value: number | null;
		/** By part: the status it was given last. */
		told: Record<string, string>;
	} = $props();

	function tell(part: string, { status }: ProgressRootState) {
		told[part] = status;
		return "";
	}
</script>

<Progress.Root {value} max={200}>
	{#snippet children({ state })}
		<text>{tell("Root", state)}</text>
		<Progress.Label>
			{#snippet children({ state: of })}<text>{tell("Label", of)}</text>{/snippet}
		</Progress.Label>
		<Progress.Track>
			{#snippet children({ state: of })}
				<text>{tell("Track", of)}</text>
				<Progress.Indicator>
					{#snippet children({ state: at })}<text>{tell("Indicator", at)}</text>{/snippet}
				</Progress.Indicator>
			{/snippet}
		</Progress.Track>
		<Progress.Value>
			{#snippet children({ state: of })}{tell("Value", of)}{/snippet}
		</Progress.Value>
	{/snippet}
</Progress.Root>
