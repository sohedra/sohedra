<!--
  An open menu whose Menu.RadioGroup has items with plain-object values (module constants, never
  held in `$state`): uncontrolled, or bound to a user `$state` that starts empty (`bound`).
-->
<script lang="ts" module>
	export const OPTIONS = [{ id: "a" }, { id: "b" }];
</script>

<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	type Option = (typeof OPTIONS)[number];

	let { bound = false }: { bound?: boolean } = $props();

	let value = $state<Option>();

	/** The bound value. */
	export function getValue() {
		return value;
	}
</script>

{#snippet items()}
	{#each OPTIONS as option (option.id)}
		<Menu.RadioItem value={option} data-testid={option.id}>{option.id}</Menu.RadioItem>
	{/each}
{/snippet}

<Menu.Root defaultOpen>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				{#if bound}
					<Menu.RadioGroup bind:value>{@render items()}</Menu.RadioGroup>
				{:else}
					<Menu.RadioGroup>{@render items()}</Menu.RadioGroup>
				{/if}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
