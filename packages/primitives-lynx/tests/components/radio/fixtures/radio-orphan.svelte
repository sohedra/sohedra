<script lang="ts">
	import { Field, Radio } from "../../../../src/index.js";

	let { part }: { part: "Indicator" | "Root" } = $props();
</script>

{#if part === "Indicator"}
	<Radio.Indicator />
{:else}
	<Field.Root>
		{#snippet children({ state })}
			<Radio.Root data-testid="radio" value="one"><text>One</text></Radio.Root>
			<text data-testid="state">{state.dirty || state.filled ? "changed" : "as it was"}</text>
		{/snippet}
	</Field.Root>
{/if}
