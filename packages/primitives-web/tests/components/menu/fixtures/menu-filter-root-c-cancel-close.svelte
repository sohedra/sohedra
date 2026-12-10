<!--
  "keeps the query when the popup-close reset is canceled": a controlled `open` toggled by an
  outside button, and a controlled query whose consumer cancels the popup-close reset.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let open = $state(true);
	let inputValue = $state("");
</script>

<button onclick={() => (open = !open)}>toggle</button>
<Menu.FilterProvider
	value={inputValue}
	onValueChange={(value, details) => {
		if (details.reason === "popup-close") {
			details.cancel();
			return;
		}
		inputValue = value;
	}}
>
	<Menu.Root {open} onOpenChange={(next) => (open = next)} modal={false}>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item>Rename</Menu.Item>
						<Menu.Item>Delete</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
