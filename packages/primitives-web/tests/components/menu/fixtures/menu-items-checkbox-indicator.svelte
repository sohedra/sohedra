<!--
  The MenuCheckboxItemIndicator test tree: a "Close" button that unchecks a checked
  Menu.CheckboxItem holding a Menu.CheckboxItemIndicator (`data-testid="indicator"`, with the
  given props) in an open, non-modal menu that stays open, and a `css` stylesheet.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuCheckboxItemIndicatorProps } from "#lib/components/menu/menu-types.js";

	let {
		css = "",
		indicator = {},
	}: { css?: string; indicator?: Partial<MenuCheckboxItemIndicatorProps> } = $props();

	let checked = $state(true);
</script>

<div>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html `<style>${css}</style>`}
	<button type="button" onclick={() => (checked = false)}>Close</button>
	<!-- The controlled `open`: the menu refuses to close. -->
	<Menu.Root open modal={false} onOpenChange={(_, details) => details.cancel()}>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.CheckboxItem {checked}>
						<Menu.CheckboxItemIndicator data-testid="indicator" {...indicator} />
					</Menu.CheckboxItem>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</div>
