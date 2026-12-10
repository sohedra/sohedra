<!-- The trees of useMenuFilterItem.test.tsx's item text cases: an open filterable menu whose first item renders `label` (`variant: "text"`, the `AsyncLabel` and `props.label`), the text "Re" +… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let {
		variant = "text",
		value,
		label = "Rename",
		tick = 0,
		labelled = false,
	}: {
		variant?: "text" | "array" | "translate" | "render";
		value?: string;
		label?: string;
		tick?: number;
		labelled?: boolean;
	} = $props();

	const itemLabel = $derived(labelled ? label : undefined);

	const translations: Record<string, string> = { Rename: "Zmień nazwę", Delete: "Usuń" };
	// The `{'Re'}{'name'}`: the text as two expressions.
	const parts = ["Re", "name"];
</script>

<Menu.FilterProvider {value}>
	<Menu.Root open={variant === "array" ? undefined : true} defaultOpen={variant === "array"}>
		{#if variant === "array"}<Menu.Trigger>Actions</Menu.Trigger>{/if}
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup data-tick={tick}>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						{#if variant === "text"}
							<Menu.Item data-testid="async-item" label={itemLabel}>{label}</Menu.Item>
							<Menu.Item>Delete</Menu.Item>
						{:else if variant === "array"}
							<Menu.Item>{parts[0]}{parts[1]}</Menu.Item>
							<Menu.Item>Delete</Menu.Item>
						{:else if variant === "translate"}
							<Menu.Item>{translations["Rename"]}</Menu.Item>
							<Menu.Item>{translations["Delete"]}</Menu.Item>
						{:else}
							<Menu.Item label={itemLabel}>
								{#snippet render({ props })}<div {...props}>{label}</div>{/snippet}
							</Menu.Item>
							<Menu.Item>Delete</Menu.Item>
						{/if}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
