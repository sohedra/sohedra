<!--
  A RadioGroup whose radios have plain-object values (module constants, never held in `$state`),
  which the demo's specs don't keep by identity: uncontrolled (`defaultValue` when `initial` is
  given), or bound to a user `$state` that starts empty (`bound`). `getValue()` reads the state.
-->
<script lang="ts" module>
	export const OPTIONS = [{ id: "a" }, { id: "b" }];
</script>

<script lang="ts">
	import RadioGroup from "#lib/components/radio-group/radio-group.svelte";
	import RadioRoot from "#lib/components/radio/radio-root.svelte";

	type Option = (typeof OPTIONS)[number];

	let {
		bound = false,
		initial,
		onValueChange,
	}: { bound?: boolean; initial?: number; onValueChange?: (value: Option) => void } = $props();

	let value = $state<Option>();

	export function getValue() {
		return value;
	}
</script>

{#snippet radios()}
	{#each OPTIONS as option (option.id)}
		<RadioRoot
			value={option}
			data-testid={option.id}
			style="display: inline-block; width: 16px; height: 16px"
		/>
	{/each}
{/snippet}

{#if bound}
	<RadioGroup bind:value {onValueChange}>{@render radios()}</RadioGroup>
{:else}
	<RadioGroup defaultValue={initial === undefined ? undefined : OPTIONS[initial]} {onValueChange}>
		{@render radios()}
	</RadioGroup>
{/if}
