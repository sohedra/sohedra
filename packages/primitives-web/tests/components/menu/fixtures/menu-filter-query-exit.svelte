<!--
  A filterable "Fruit" menu whose app holds the query and whose popup animates out for 10s. Typing
  adds a `Create "<query>"` item, or (`external`) the app filters the fruits itself with the
  provider's filter off. `removeOnClose` removes the menu once its exit completes.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootActions, MenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		onValueChange,
		rootProps = {},
		external = false,
		removeOnClose = false,
	}: {
		onValueChange: (value: string, reason: string) => void;
		rootProps?: Partial<MenuRootProps<unknown>>;
		external?: boolean;
		removeOnClose?: boolean;
	} = $props();

	const fruits = ["Apple", "Apricot", "Banana"];
	const { contains } = Menu.useFilter();

	let query = $state("");
	let rendered = $state(true);
	let root: MenuRootActions | undefined = $state();
	const results = $derived(fruits.filter((fruit) => contains(fruit, query)));

	/** Menu.Root's `unmount()` action. */
	export function unmount(): void {
		root?.unmount();
	}
</script>

{#if rendered}
	<Menu.FilterProvider
		filter={external ? null : undefined}
		bind:value={
			() => query,
			(value) => {
				query = value;
			}
		}
		onValueChange={(value, eventDetails) => onValueChange(value, eventDetails.reason)}
	>
		<Menu.Root
			bind:this={root}
			{...rootProps}
			onOpenChangeComplete={(open) => {
				rootProps.onOpenChangeComplete?.(open);
				if (!open && removeOnClose) {
					rendered = false;
				}
			}}
		>
			<Menu.Trigger>Fruit</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup data-testid="popup" class="filter-menu-query-exit-test">
						<Menu.Input aria-label="Filter fruit" />
						<Menu.List>
							{#if external}
								{#each results as fruit (fruit)}
									<Menu.Item>{fruit}</Menu.Item>
								{/each}
							{:else}
								{#each fruits as fruit (fruit)}
									<Menu.Item>{fruit}</Menu.Item>
								{/each}
								{#if query !== ""}
									<Menu.Item label={query}>{`Create "${query}"`}</Menu.Item>
								{/if}
							{/if}
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
{/if}

<style>
	@keyframes -global-filter-menu-query-exit-test {
		to {
			opacity: 0;
		}
	}
	:global(.filter-menu-query-exit-test[data-ending-style]) {
		animation: filter-menu-query-exit-test 10s linear;
	}
</style>
