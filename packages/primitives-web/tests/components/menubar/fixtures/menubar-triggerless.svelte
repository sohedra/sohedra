<!--
  The "keeps focus on an outside target when a triggerless menubar menu closes" tree: a
  controlled, kept-mounted menu without a trigger inside a menubar, after an outside button.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import { Menubar } from "#lib/components/menubar/index.js";

	let open = $state(true);
</script>

<button data-testid="outside" type="button">Outside</button>
<Menubar>
	<Menu.Root bind:open>
		<Menu.Portal keepMounted>
			<Menu.Positioner>
				<Menu.Popup data-testid="triggerless-menu">
					<Menu.Item>Item</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menubar>
