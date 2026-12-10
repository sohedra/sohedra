<!-- The popupConformanceTests tree for Combobox.Root (ComboboxRoot.test.tsx): Root, the Input (the suite's trigger), Portal, Positioner, Popup, and the List (which carries the listbox role and… -->
<script lang="ts">
	import type { ComboboxRootActions } from "#lib/components/combobox/combobox-types.js";
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		open = $bindable(),
		rootProps = {},
		portalProps = {},
		popupProps = {},
	}: {
		open?: boolean;
		rootProps?: Record<string, unknown>;
		portalProps?: Record<string, unknown>;
		popupProps?: Record<string, unknown>;
	} = $props();

	let root: ComboboxRootActions | undefined = $state();

	/** The Root's `close()` and `unmount()`, for the popup suites. */
	export const rootActions = {
		close: () => root?.close(),
		unmount: () => root?.unmount(),
	};
</script>

<Combobox.Root bind:this={root} bind:open {...rootProps}>
	<Combobox.Input data-testid="trigger" aria-label="Search" />
	<Combobox.Portal {...portalProps}>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List {...popupProps}>
					<Combobox.Item value="item">Item</Combobox.Item>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
