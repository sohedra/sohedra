<!--
  The `Test` (MenuFilterRoot.webkit.test.tsx): a default-open filterable menu. `autoFocus`
  is the input's `autofocus`, `inputKey` remounts it (React's `key`), `showInput: false` removes
  it.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let {
		autoFocus,
		inputKey,
		showInput = true,
	}: { autoFocus?: boolean; inputKey?: string; showInput?: boolean } = $props();
</script>

<Menu.FilterProvider>
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					{#if showInput}
						{#key inputKey}
							<Menu.Input aria-label="Filter actions" autofocus={autoFocus} />
						{/key}
					{/if}
					<Menu.List>
						<Menu.Item>Apple</Menu.Item>
						<Menu.Item>Banana</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
