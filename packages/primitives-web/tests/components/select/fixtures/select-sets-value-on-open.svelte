<!--
  A select over `options` whose app picks a value in `onOpenChange` as it opens: the one `next`
  gives for the current value.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";

	let {
		options,
		initial,
		next,
		onValueChange,
	}: {
		options: readonly unknown[];
		initial: unknown;
		next: (value: unknown) => unknown;
		onValueChange?: (value: unknown) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state.raw(initial);
	const text = (item: unknown) => (typeof item === "string" ? item : (item as { id: string }).id);
</script>

<Select.Root
	bind:value={() => value, () => {}}
	{onValueChange}
	onOpenChange={(open) => {
		if (open) {
			value = next(value);
		}
	}}
	isItemEqualToValue={(item: unknown, selected: unknown) => text(item) === text(selected)}
	itemToStringLabel={text}
>
	<Select.Trigger><Select.Value /></Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup class="sets-value-on-open">
				{#each options as option (option)}
					<Select.Item value={option}>{text(option)}</Select.Item>
				{/each}
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>

<style>
	@keyframes -global-sets-value-exit {
		to {
			opacity: 0;
		}
	}
	:global(.sets-value-on-open[data-ending-style]) {
		animation: sets-value-exit 10s linear;
	}
</style>
