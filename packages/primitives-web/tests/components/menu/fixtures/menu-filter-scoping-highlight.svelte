<!--
  The `prop: onItemHighlighted` trees. `default`: the `HighlightMenu` (Delete is labelled
  "Remove"); `insert`: `InsertMenu` (`extra` inserts Archive first); `append`: `AppendMenu`
  (`extra` appends Zebra).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		variant = "default",
		extra = false,
		autoHighlight,
		onItemHighlighted,
	}: {
		variant?: "default" | "insert" | "append";
		extra?: boolean;
		autoHighlight?: boolean;
		onItemHighlighted?: MenuRootProps["onItemHighlighted"];
	} = $props();
</script>

<Menu.FilterProvider {autoHighlight}>
	<Menu.Root open {onItemHighlighted}>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					{#if variant === "append"}
						<Menu.Input aria-label="Filter reports" />
						<Menu.List>
							<Menu.Item>Report A</Menu.Item>
							<Menu.Item>Report B</Menu.Item>
							<Menu.Item>Other</Menu.Item>
							{#if extra}
								<Menu.Item>Zebra</Menu.Item>
							{/if}
						</Menu.List>
					{:else}
						<Menu.Input aria-label="Filter actions" />
						<Menu.List>
							{#if variant === "insert" && extra}
								<Menu.Item>Archive</Menu.Item>
							{/if}
							<Menu.Item>Rename</Menu.Item>
							{#if variant === "default"}
								<Menu.Item label="Remove">Delete</Menu.Item>
							{:else}
								<Menu.Item>Delete</Menu.Item>
							{/if}
							<Menu.Item>Duplicate</Menu.Item>
						</Menu.List>
					{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
