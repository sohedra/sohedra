<!--
  `count` checkboxes sharing one `checked` state (starting at `initial`), each with a
  Checkbox.Indicator (`data-testid="indicator"`, or `indicator-<index>` when `count` is given), and
  a "Toggle" button that flips the state: one change unchecks them all at once.
-->
<script lang="ts">
	import CheckboxIndicator from "#lib/components/checkbox/checkbox-indicator.svelte";
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import type { CheckboxIndicatorProps } from "#lib/components/checkbox/checkbox-types.js";

	let {
		initial = true,
		count,
		indicator = {},
	}: { initial?: boolean; count?: number; indicator?: CheckboxIndicatorProps } = $props();

	// svelte-ignore state_referenced_locally
	let checked = $state(initial);
</script>

<button type="button" onclick={() => (checked = !checked)}>Toggle</button>
{#if count === undefined}
	<CheckboxRoot {checked}>
		<CheckboxIndicator data-testid="indicator" {...indicator} />
	</CheckboxRoot>
{:else}
	{#each { length: count }, index (index)}
		<CheckboxRoot {checked}>
			<CheckboxIndicator data-testid={`indicator-${index}`} {...indicator} />
		</CheckboxRoot>
	{/each}
{/if}
